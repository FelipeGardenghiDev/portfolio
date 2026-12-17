import { defineConfig } from 'vite';
import { resolve } from 'path';
import fs from 'node:fs';

function generateGitHubPagesRoutes() {
  return {
    name: 'generate-github-pages-routes',
    closeBundle() {
      const distDir = resolve(__dirname, 'dist');
      const indexHtmlPath = resolve(distDir, 'index.html');
      if (!fs.existsSync(indexHtmlPath)) return;

      const html = fs.readFileSync(indexHtmlPath, 'utf-8');
      for (const routeFile of ['tech.html', 'music.html', '404.html']) {
        fs.writeFileSync(resolve(distDir, routeFile), html);
      }
    },
  };
}

export default defineConfig({
  base: '/',
  root: '.',
  publicDir: 'public',
  plugins: [generateGitHubPagesRoutes()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        bio: resolve(__dirname, 'bio/index.html'),
        doom: resolve(__dirname, 'doom/index.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
});
