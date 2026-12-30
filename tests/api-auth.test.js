const assert = require('node:assert/strict');
const { afterEach, beforeEach, test } = require('node:test');
const handler = require('../lib/supabase-api.js');
const sendOtpHandler = require('../api/auth/send-otp.js');

const originalFetch = global.fetch;
const originalEnv = {
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  VERCEL: process.env.VERCEL
};

beforeEach(() => {
  process.env.SUPABASE_URL = 'https://project.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'public-key';
  process.env.VERCEL = '1';
});

afterEach(() => {
  global.fetch = originalFetch;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function makeResponse() {
  return {
    headers: {},
    statusCode: 200,
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value; }
  };
}

async function invoke(path, body, headers = {}) {
  const req = {
    url: `/api/${path}`,
    method: 'POST',
    headers: {
      host: 'dating.vercel.app',
      origin: 'https://dating.vercel.app',
      'x-forwarded-proto': 'https',
      ...headers
    },
    body
  };
  const res = makeResponse();
  await handler(req, res);
  return res;
}

test('explicit Vercel OTP route reaches the shared auth handler', async () => {
  global.fetch = async url => {
    assert.equal(url, 'https://project.supabase.co/auth/v1/otp');
    return new Response(JSON.stringify({ message: 'Invalid email address' }), {
      status: 422,
      headers: { 'content-type': 'application/json' }
    });
  };
  const req = {
    url: '/api/auth/send-otp',
    method: 'POST',
    headers: {
      host: 'dating.vercel.app',
      origin: 'https://dating.vercel.app',
      'x-forwarded-proto': 'https'
    },
    body: { email: 'not-an-email', shouldCreateUser: true }
  };
  const res = makeResponse();

  await sendOtpHandler(req, res);

  assert.equal(res.statusCode, 422);
  assert.deepEqual(JSON.parse(res.body), { message: 'Invalid email address' });
});

test('OTP verification keeps session tokens in secure HttpOnly cookies', async () => {
  global.fetch = async () => new Response(JSON.stringify({
    access_token: 'access-secret',
    refresh_token: 'refresh-secret',
    expires_in: 3600
  }), { status: 200, headers: { 'content-type': 'application/json' } });

  const response = await invoke('auth/verify-otp', {
    email: 'student@gmail.com',
    token: '123456',
    type: 'email'
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(JSON.parse(response.body), { ok: true });
  assert.match(response.headers['Set-Cookie'][0], /^__Host-hhmt_access=.*; Path=\/; HttpOnly; SameSite=Lax; Secure/);
  assert.match(response.headers['Set-Cookie'][1], /^__Host-hhmt_refresh=.*; Path=\/; HttpOnly; SameSite=Lax; Secure/);
  assert.doesNotMatch(response.body, /access-secret|refresh-secret/);
});

test('database proxy rejects unauthenticated access before contacting Supabase', async () => {
  let contactedSupabase = false;
  global.fetch = async () => {
    contactedSupabase = true;
    throw new Error('Unexpected upstream request');
  };

  const response = await invoke('supabase', { resource: 'profiles', method: 'GET' });

  assert.equal(response.statusCode, 401);
  assert.equal(contactedSupabase, false);
});

test('database proxy forwards only the HttpOnly-cookie session and rejects cross-origin requests', async () => {
  global.fetch = async (_url, options) => {
    assert.equal(options.headers.Authorization, 'Bearer access-secret');
    return new Response('[{"id":"profile-1"}]', {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };

  const crossOrigin = await invoke('supabase', {
    resource: 'profiles',
    method: 'GET'
  }, {
    origin: 'https://attacker.example',
    cookie: '__Host-hhmt_access=access-secret'
  });
  assert.equal(crossOrigin.statusCode, 403);

  const allowed = await invoke('supabase', {
    resource: 'profiles',
    method: 'GET',
    query: 'select=%2A'
  }, { cookie: '__Host-hhmt_access=access-secret' });
  assert.equal(allowed.statusCode, 200);
  assert.deepEqual(JSON.parse(allowed.body), [{ id: 'profile-1' }]);
});

test('database proxy rejects resources outside its allowlist', async () => {
  global.fetch = async () => {
    throw new Error('Unexpected upstream request');
  };

  const response = await invoke('supabase', {
    resource: 'auth/users',
    method: 'GET'
  }, { cookie: '__Host-hhmt_access=access-secret' });

  assert.equal(response.statusCode, 400);
});

test('database proxy refreshes expired sessions and rotates both cookies', async () => {
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push({ url, options });
    if (url.includes('/rest/v1/profiles')) {
      if (options.headers.Authorization === 'Bearer expired-access') {
        return new Response('{"message":"expired"}', { status: 401 });
      }
      assert.equal(options.headers.Authorization, 'Bearer fresh-access');
      return new Response('[{"id":"profile-1"}]', { status: 200 });
    }
    assert.match(url, /auth\/v1\/token\?grant_type=refresh_token$/);
    assert.deepEqual(JSON.parse(options.body), { refresh_token: 'old-refresh' });
    return new Response(JSON.stringify({
      access_token: 'fresh-access',
      refresh_token: 'fresh-refresh',
      expires_in: 3600
    }), { status: 200 });
  };

  const response = await invoke('supabase', {
    resource: 'profiles',
    method: 'GET'
  }, {
    cookie: '__Host-hhmt_access=expired-access; __Host-hhmt_refresh=old-refresh'
  });

  assert.equal(response.statusCode, 200);
  assert.equal(requests.length, 3);
  assert.match(response.headers['Set-Cookie'][0], /fresh-access/);
  assert.match(response.headers['Set-Cookie'][1], /fresh-refresh/);
});
