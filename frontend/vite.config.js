import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { API_PROXY_TARGET } = loadEnv(mode, process.cwd(), 'API_PROXY_');
  return {
    // Only Vite's built-ins are available to client code. The proxy stays server-side.
    envPrefix: [],
    worker: { rolldownOptions: { output: {
      comments: false,
      minify: { compress: { dropConsole: true, dropDebugger: true } },
    } } },
    plugins: [react()],
    build: {
      sourcemap: false,
      minify: 'oxc',
      license: { fileName: 'third-party-licenses.txt' },
      rolldownOptions: { output: {
        comments: false,
        minify: { compress: { dropConsole: true, dropDebugger: true } },
      } },
    },
    server: {
      proxy: {
        '/api': {
          target: API_PROXY_TARGET || 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
    },
  };
});
