// Keep the browser proxy limited to the application's RLS-protected resources.
const TABLES = new Set([
  'schools',
  'profiles',
  'reports',
  'feedback',
  'messages',
  'global_messages'
]);

const RPCS = new Set([
  'is_admin',
  'confirm_age',
  'touch_last_seen',
  'get_discover_profiles',
  'swipe_user',
  'get_incoming_likes',
  'start_direct_chat',
  'get_my_matches',
  'mark_messages_read',
  'unmatch_user',
  'block_user',
  'delete_my_account',
  'admin_stats',
  'get_global_messages',
  'get_public_profile'
]);

function getConfig() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variable.');
  return { url: url.replace(/\/+$/, ''), key };
}

function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map(part => {
    const index = part.indexOf('=');
    return index < 0 ? ['', ''] : [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
  }).filter(([key]) => key));
}

function cookieOptions(maxAge) {
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `Path=/; HttpOnly; SameSite=Lax${secure}${maxAge !== undefined ? `; Max-Age=${maxAge}` : ''}`;
}

function cookieName(name) {
  return `${process.env.VERCEL ? '__Host-' : ''}hhmt_${name}`;
}

function setSessionCookies(res, session) {
  const accessAge = Math.max(60, Number(session.expires_in) || 3600);
  res.setHeader('Set-Cookie', [
    `${cookieName('access')}=${encodeURIComponent(session.access_token)}; ${cookieOptions(accessAge)}`,
    `${cookieName('refresh')}=${encodeURIComponent(session.refresh_token)}; ${cookieOptions(30 * 24 * 60 * 60)}`
  ]);
}

function clearSessionCookies(res) {
  res.setHeader('Set-Cookie', [
    `${cookieName('access')}=; ${cookieOptions(0)}`,
    `${cookieName('refresh')}=; ${cookieOptions(0)}`
  ]);
}

function sendJson(res, status, value) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(value));
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const isLocalHost = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || '');
    const forwardedProtocol = req.headers['x-forwarded-proto'];
    const protocol = String(forwardedProtocol || (isLocalHost
      ? originUrl.protocol.slice(0, -1)
      : process.env.VERCEL ? 'https' : 'http'))
      .split(',')[0]
      .trim();
    return originUrl.origin === `${protocol}://${req.headers.host}`;
  } catch {
    return false;
  }
}

async function readJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (Buffer.isBuffer(req.body)) return JSON.parse(req.body.toString('utf8'));
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

async function refreshSession(config, cookies, res) {
  const refreshToken = cookies[cookieName('refresh')];
  if (!refreshToken) return null;
  const response = await fetch(`${config.url}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: config.key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken })
  });
  const session = await response.json().catch(() => null);
  if (!response.ok || !session?.access_token || !session?.refresh_token) return null;
  setSessionCookies(res, session);
  return session;
}

async function proxySupabase(req, res, config, cookies, body) {
  const resource = String(body.resource || '');
  const isRpc = resource.startsWith('rpc/');
  const name = isRpc ? resource.slice(4) : resource;
  if (isRpc ? !RPCS.has(name) : !TABLES.has(name)) {
    return sendJson(res, 400, { error: { message: 'Unsupported Supabase resource.' } });
  }
  const method = String(body.method || 'GET').toUpperCase();
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method) || (isRpc && method !== 'POST')) {
    return sendJson(res, 405, { error: { message: 'Unsupported method.' } });
  }
  if (method !== 'GET' && !sameOrigin(req)) {
    return sendJson(res, 403, { error: { message: 'Cross-origin request rejected.' } });
  }
  let accessToken = cookies[cookieName('access')];
  const refreshToken = cookies[cookieName('refresh')];
  if (!accessToken && refreshToken) {
    const session = await refreshSession(config, cookies, res);
    accessToken = session?.access_token;
    if (!accessToken) clearSessionCookies(res);
  }
  if (!accessToken && (isRpc || name !== 'schools' || method !== 'GET')) {
    return sendJson(res, 401, { error: { message: 'Authentication required.' } });
  }

  const suffix = isRpc ? `/rest/v1/rpc/${name}` : `/rest/v1/${name}`;
  const query = body.query ? `?${body.query}` : '';
  const upstream = async accessToken => fetch(`${config.url}${suffix}${query}`, {
    method,
    headers: {
      apikey: config.key,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(body.returning ? { Prefer: 'return=representation' } : {}),
      ...(body.single ? { Accept: 'application/vnd.pgrst.object+json' } : {}),
      ...(body.body !== undefined ? { 'Content-Type': 'application/json' } : {})
    },
    ...(body.body !== undefined ? { body: JSON.stringify(body.body) } : {})
  });

  let response = await upstream(accessToken);
  if (response.status === 401 && refreshToken) {
    const session = await refreshSession(config, cookies, res);
    if (session) response = await upstream(session.access_token);
    else clearSessionCookies(res);
  }
  res.statusCode = response.status;
  const contentType = response.headers.get('content-type');
  if (contentType) res.setHeader('Content-Type', contentType);
  const content = Buffer.from(await response.arrayBuffer());
  res.end(content);
}

async function handleAuth(req, res, config, route, cookies, body) {
  if (route === 'auth/send-otp') {
    const response = await fetch(`${config.url}/auth/v1/otp`, {
      method: 'POST',
      headers: { apikey: config.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: body.email,
        create_user: body.shouldCreateUser !== false
      })
    });
    return sendJson(res, response.status, await response.json().catch(() => ({})));
  }

  if (route === 'auth/verify-otp') {
    if (body.type !== 'email' || !body.email || !body.token) {
      return sendJson(res, 400, { error: { message: 'Invalid OTP verification request.' } });
    }
    const response = await fetch(`${config.url}/auth/v1/verify`, {
      method: 'POST',
      headers: { apikey: config.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: body.email, token: body.token, type: 'email' })
    });
    const session = await response.json().catch(() => ({}));
    if (!response.ok) return sendJson(res, response.status, session);
    if (!session.access_token || !session.refresh_token) {
      return sendJson(res, 502, { error: { message: 'Supabase did not return a valid session.' } });
    }
    setSessionCookies(res, session);
    return sendJson(res, 200, { ok: true });
  }

  if (route === 'auth/user') {
    let accessToken = cookies[cookieName('access')];
    if (!accessToken && cookies[cookieName('refresh')]) {
      const session = await refreshSession(config, cookies, res);
      accessToken = session?.access_token;
    }
    if (!accessToken) return sendJson(res, 200, { user: null });
    let response = await fetch(`${config.url}/auth/v1/user`, {
      headers: { apikey: config.key, Authorization: `Bearer ${accessToken}` }
    });
    if (response.status === 401 && cookies[cookieName('refresh')]) {
      const session = await refreshSession(config, cookies, res);
      if (session) {
        response = await fetch(`${config.url}/auth/v1/user`, {
          headers: { apikey: config.key, Authorization: `Bearer ${session.access_token}` }
        });
      } else {
        clearSessionCookies(res);
      }
    }
    if (response.status === 401) return sendJson(res, 200, { user: null });
    const user = await response.json().catch(() => null);
    return sendJson(res, response.status, { user });
  }

  if (route === 'auth/sign-out') {
    const accessToken = cookies[cookieName('access')];
    if (accessToken) {
      await fetch(`${config.url}/auth/v1/logout`, {
        method: 'POST',
        headers: { apikey: config.key, Authorization: `Bearer ${accessToken}` }
      });
    }
    clearSessionCookies(res);
    return sendJson(res, 200, { ok: true });
  }
  return sendJson(res, 404, { error: { message: 'Unknown auth endpoint.' } });
}

async function handleRequest(req, res, routeOverride) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const route = routeOverride || new URL(req.url, `http://${req.headers.host || 'localhost'}`)
      .pathname.replace(/^\/api\//, '');
    if (!sameOrigin(req)) return sendJson(res, 403, { error: { message: 'Cross-origin request rejected.' } });
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return sendJson(res, 405, { error: { message: 'Method not allowed.' } });
    }

    const config = getConfig();
    const cookies = parseCookies(req.headers.cookie);
    const body = await readJson(req);

    if (route.startsWith('auth/')) return await handleAuth(req, res, config, route, cookies, body);
    if (route === 'supabase') return await proxySupabase(req, res, config, cookies, body);

    if (route === 'storage/upload') {
      let accessToken = cookies[cookieName('access')];
      const refreshToken = cookies[cookieName('refresh')];
      if (!accessToken && refreshToken) {
        const session = await refreshSession(config, cookies, res);
        accessToken = session?.access_token;
        if (!accessToken) clearSessionCookies(res);
      }
      if (body.bucket !== 'avatars' || !accessToken) {
        return sendJson(res, 401, { error: { message: 'Authentication required.' } });
      }
      if (typeof body.path !== 'string' || body.path.length > 500 || body.path.split('/').length < 2) {
        return sendJson(res, 400, { error: { message: 'Invalid storage path.' } });
      }
      const bytes = Buffer.from(String(body.file || ''), 'base64');
      if (!bytes.length || bytes.length > 3 * 1024 * 1024) {
        return sendJson(res, 413, { error: { message: 'Image must be between 1 byte and 3 MB.' } });
      }
      const objectPath = body.path.split('/').map(encodeURIComponent).join('/');
      const upload = async accessToken => fetch(
        `${config.url}/storage/v1/object/avatars/${objectPath}`,
        {
          method: 'POST',
          headers: {
            apikey: config.key,
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': String(body.contentType || 'application/octet-stream'),
            'x-upsert': body.upsert ? 'true' : 'false'
          },
          body: bytes
        }
      );
      let response = await upload(accessToken);
      if (response.status === 401 && refreshToken) {
        const session = await refreshSession(config, cookies, res);
        if (session) response = await upload(session.access_token);
        else clearSessionCookies(res);
      }
      res.statusCode = response.status;
      res.setHeader('Content-Type', response.headers.get('content-type') || 'application/json');
      return res.end(Buffer.from(await response.arrayBuffer()));
    }

    return sendJson(res, 404, { error: { message: 'Unknown API endpoint.' } });
  } catch (error) {
    console.error('API request failed:', error);
    return sendJson(res, 500, { error: { message: 'Internal server error.' } });
  }
}

function handler(req, res) {
  return handleRequest(req, res);
}

handler.forRoute = route => (req, res) => handleRequest(req, res, route);

module.exports = handler;
