import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const { BACKEND_ORIGIN } = loadEnv(mode, process.cwd(), 'BACKEND_ORIGIN')
  const backend = new URL(BACKEND_ORIGIN || 'http://127.0.0.1:8000')
  if (!['http:', 'https:'].includes(backend.protocol) || backend.href !== backend.origin + '/') {
    throw new Error('BACKEND_ORIGIN must be an HTTP(S) origin without credentials, path or query.')
  }
  return {
    plugins: [react(), tailwindcss()],
    test: { include: ['src/test/**/*.test.{ts,tsx}'], environment: 'jsdom' },
    server: {
      proxy: {
        '^/api/health(?:\\?|$)': {
          target: backend.origin,
          changeOrigin: true,
          rewrite: (path: string) => path.slice('/api'.length),
        },
        '/api/': { target: backend.origin, changeOrigin: true },
      },
    },
  }
})
