import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

function normalizeBase(raw: string | undefined): string {
  const value = (raw || '/').trim() || '/'
  if (value === '/') return '/'
  const withSlash = value.startsWith('/') ? value : `/${value}`
  return withSlash.endsWith('/') ? withSlash : `${withSlash}/`
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const base = normalizeBase(
    process.env.NEXT_PUBLIC_BASE_PATH || env.NEXT_PUBLIC_BASE_PATH || env.VITE_BASE_PATH || env.BASE_PATH
  )
  const apiTarget = env.VITE_DEV_API_PROXY || 'http://127.0.0.1:3000'

  return {
    base,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      proxy: {
        [`${base === '/' ? '' : base.replace(/\/$/, '')}/api`]: {
          target: apiTarget,
          changeOrigin: true,
          rewrite: (path) => {
            if (base === '/') return path
            const prefix = base.replace(/\/$/, '')
            return path.startsWith(prefix) ? path.slice(prefix.length) || '/' : path
          },
        },
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
  }
})
