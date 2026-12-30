import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from 'node:process';
import { fileURLToPath, URL } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// The local HTTPS certificate of the dev server. CI has none, so only the dev server asks for it.
function devCertificate() {
  const folder = env.APPDATA ? `${env.APPDATA}/ASP.NET/https` : `${env.HOME}/.aspnet/https`;
  const cert = join(folder, 'olmcp.client.pem');
  const key = join(folder, 'olmcp.client.key');
  if (!existsSync(cert) || !existsSync(key)) {
    mkdirSync(folder, { recursive: true });
    const args = ['dev-certs', 'https', '--export-path', cert, '--format', 'Pem', '--no-password'];
    if (spawnSync('dotnet', args, { stdio: 'inherit' }).status !== 0) {
      throw new Error('Could not create certificate.');
    }
  }
  return { cert: readFileSync(cert), key: readFileSync(key) };
}

// The server address that Visual Studio passes.
const target = env.ASPNETCORE_HTTPS_PORT
  ? `https://localhost:${env.ASPNETCORE_HTTPS_PORT}`
  : (env.ASPNETCORE_URLS?.split(';')[0] ?? 'https://localhost:7116');
const toServer = { target, secure: false };

// The dev server adds the styles by script, so the hidden start message of index.html would flash on each load.
// The link loads them first, as in the built site. Not in the tests: each one names the styles it needs.
const stylesFirst: Plugin = {
  name: 'styles-first',
  apply: (_, { command }) => command === 'serve' && !env.VITEST,
  transformIndexHtml: () => [{ tag: 'link', attrs: { rel: 'stylesheet', href: '/src/index.css' }, injectTo: 'head' }],
};

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), tailwindcss(), stylesFirst],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 65319,
    strictPort: true,
    proxy: { '/api': toServer, '/health': toServer },
    ...(command === 'serve' && mode !== 'test' && !env.VITEST ? { https: devCertificate() } : {}),
  },
  // Bundled up front, or Vite reloads a test while it runs.
  optimizeDeps: {
    include: ['@tanstack/react-query', 'lucide-react', 'react-dom/client', 'react-router', 'react-router/dom'],
  },
  build: {
    outDir: '../OLMCP.Server/wwwroot',
    emptyOutDir: true,
    // The security policy allows no inline data.
    assetsInlineLimit: 0,
    // For the size check and the notices file. Neither list may ship.
    ...(mode === 'report' ? { manifest: true, license: { fileName: 'licenses.json' } } : {}),
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.ts'],
    setupFiles: ['./test/setup.ts'],
    api: { port: Number(env.OLMCP_VITEST_PORT ?? 7219), strictPort: true },
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      screenshotFailures: false,
      instances: [{ browser: 'chromium' }],
    },
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      thresholds: { lines: 85, branches: 80 },
    },
  },
}));
