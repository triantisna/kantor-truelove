import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { attachLocalApiMiddleware } from './scripts/local-api.mjs';

function localHqApiPlugin(mode: string): Plugin {
  return {
    name: 'truelove-local-hq-api',
    configureServer(server) {
      // Baca GEMINI_API_KEY & GEMINI_MODEL khusus sisi server Node.js (tidak pernah diekspos ke browser).
      const readServerEnv = () => loadEnv(mode, server.config.root, '');
      attachLocalApiMiddleware(server, readServerEnv);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localHqApiPlugin(mode)],
}));
