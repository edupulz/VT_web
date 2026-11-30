import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';
import { createDevContactMiddleware } from './server/devContactMiddleware.js';

function devContactApiPlugin(rootDir) {
  return {
    name: 'vijayantech-dev-contact-api',
    configureServer(server) {
      server.middlewares.use(createDevContactMiddleware(rootDir));
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(env.VITE_PHP_PROXY ? [] : [devContactApiPlugin(process.cwd())]),
    ],
    server: env.VITE_PHP_PROXY
      ? {
          proxy: {
            '/api': {
              target: env.VITE_PHP_PROXY,
              changeOrigin: false,
            },
          },
        }
      : undefined,
  };
});
