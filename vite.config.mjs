import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);

function localApiMiddlewarePlugin() {
  return {
    name: 'local-supabase-api-middleware',
    configureServer(server) {
      const apiHandler = require('./lib/supabase-api.js');
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next();
        apiHandler(req, res);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const supabaseUrl = process.env.SUPABASE_URL || env.SUPABASE_URL || env.VITE_SUPABASE_URL || '';
  const supabaseAnonKey =
    process.env.SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '';

  if (supabaseUrl && !process.env.SUPABASE_URL) {
    process.env.SUPABASE_URL = supabaseUrl;
  }
  if (supabaseAnonKey && !process.env.SUPABASE_ANON_KEY) {
    process.env.SUPABASE_ANON_KEY = supabaseAnonKey;
  }

  return {
    plugins: [react(), localApiMiddlewarePlugin()],
    define: {
      __APP_SUPABASE_URL__: JSON.stringify(supabaseUrl),
      __APP_SUPABASE_ANON_KEY__: JSON.stringify(supabaseAnonKey),
    },
    build: {
      outDir: 'dist',
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          admin: resolve(__dirname, 'admin.html'),
        },
      },
    },
    server: {
      port: 5173,
      open: false,
    },
  };
});
