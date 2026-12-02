import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
// In dev, /api is proxied to your backend, so CORS is not needed.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return { plugins: [react()], server: { proxy: { '/api': env.VITE_PROXY_TARGET || 'http://localhost:8000' } } }
})
