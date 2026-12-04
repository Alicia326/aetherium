import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

function normalizeBase(raw: string | undefined): string {
  const v = (raw || '/').trim() || '/'
  if (v === '/') return '/'
  const withSlash = v.startsWith('/') ? v : `/${v}`
  return withSlash.endsWith('/') ? withSlash : `${withSlash}/`
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // 部署基址：VITE_BASE_PATH 或 BASE_PATH（与后台一致），如 /wanxiangji/
  const base = normalizeBase(env.VITE_BASE_PATH || env.BASE_PATH)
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
        // 开发时把 API 转到本地后台（含基址前缀）
        [`${base === '/' ? '' : base.replace(/\/$/, '')}/api`]: {
          target: apiTarget,
          changeOrigin: true,
          rewrite: (p) => {
            if (base === '/') return p
            const prefix = base.replace(/\/$/, '')
            return p.startsWith(prefix) ? p.slice(prefix.length) || '/' : p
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
