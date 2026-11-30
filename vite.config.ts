import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

function adminSpaFallbackPlugin(): Plugin {
  const rewriteMiddleware = (req: { url?: string }, _res: unknown, next: () => void) => {
    if (req.url) {
      const [pathname, search] = req.url.split('?');
      const lower = (pathname || '').toLowerCase();
      if (
        lower === '/admin.html' ||
        lower === '/admin/index.html' ||
        lower === '/my-uploads.html' ||
        lower === '/my-uploads/index.html' ||
        lower === '/my-uploaded-pyqs.html'
      ) {
        req.url = search ? `/index.html?${search}` : '/index.html';
      }
    }
    next();
  };

  return {
    name: 'admin-spa-fallback',
    configureServer(server) {
      server.middlewares.use(rewriteMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewriteMiddleware);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), adminSpaFallbackPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      strictPort: true,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
