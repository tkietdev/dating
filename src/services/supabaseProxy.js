/* ==========================================================================
   Same-Origin Supabase Proxy Client (Compatible with /api/* Vercel Functions)
   Keeps JWT safely in HttpOnly cookies on the server.
   ========================================================================== */
import { SUPABASE_URL } from '../utils/constants';

export function createSupabaseProxyClient() {
  const apiRequest = async (path, body, options = {}) => {
    const response = await fetch(path, {
      method: options.method || 'POST',
      credentials: 'same-origin',
      headers: options.headers || { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const result = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      const error = result?.error || result || {};
      const msg =
        error.message ||
        error.msg ||
        error.error_description ||
        result?.msg ||
        result?.message ||
        `Request failed (${response.status}).`;
      const err = Object.assign(new Error(msg), error, { status: response.status });
      return { data: null, error: err };
    }
    return { data: result, error: null };
  };

  const from = (table) => {
    let method = 'GET';
    let body;
    let single = false;
    let returning = false;
    const params = new URLSearchParams();
    return {
      select(columns = '*') {
        params.set('select', columns);
        returning = method !== 'GET';
        return this;
      },
      insert(value) {
        method = 'POST';
        body = value;
        return this;
      },
      update(value) {
        method = 'PATCH';
        body = value;
        return this;
      },
      delete() {
        method = 'DELETE';
        return this;
      },
      eq(column, value) {
        params.append(column, `eq.${value}`);
        return this;
      },
      order(column, { ascending = true } = {}) {
        const order = params.get('order');
        params.set(
          'order',
          [order, `${column}.${ascending ? 'asc' : 'desc'}`].filter(Boolean).join(',')
        );
        return this;
      },
      limit(value) {
        params.set('limit', String(value));
        return this;
      },
      single() {
        single = true;
        return this;
      },
      then(resolve, reject) {
        return apiRequest('/api/supabase', {
          resource: table,
          method,
          query: params.toString(),
          body,
          returning,
          single,
        }).then(resolve, reject);
      },
    };
  };

  return {
    from,
    rpc(name, args = {}) {
      return apiRequest('/api/supabase', {
        resource: `rpc/${name}`,
        method: 'POST',
        body: args,
      });
    },
    auth: {
      signInWithOtp({ email, options = {} }) {
        return apiRequest('/api/auth/send-otp', {
          email,
          shouldCreateUser: options.shouldCreateUser !== false,
        });
      },
      verifyOtp({ email, token, type }) {
        return apiRequest('/api/auth/verify-otp', { email, token, type });
      },
      async getUser() {
        const result = await apiRequest('/api/auth/user');
        return {
          data: { user: result.data?.user || null },
          error: result.error,
        };
      },
      signOut() {
        return apiRequest('/api/auth/sign-out', {});
      },
    },
    storage: {
      from(bucket) {
        return {
          async upload(path, file, { upsert = false } = {}) {
            const bytes = new Uint8Array(await file.arrayBuffer());
            let binary = '';
            for (let i = 0; i < bytes.length; i += 0x8000) {
              binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
            }
            return apiRequest('/api/storage/upload', {
              bucket,
              path,
              contentType: file.type || 'application/octet-stream',
              upsert,
              file: btoa(binary),
            });
          },
          getPublicUrl(path) {
            return {
              data: {
                publicUrl: `${SUPABASE_URL}/storage/v1/object/public/${encodeURIComponent(
                  bucket
                )}/${path.split('/').map(encodeURIComponent).join('/')}`,
              },
            };
          },
        };
      },
    },
  };
}
