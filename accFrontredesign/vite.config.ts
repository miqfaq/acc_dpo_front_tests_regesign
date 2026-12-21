import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    port: 5173,
    strictPort: true,
    proxy: {
      '^/api/accreditation/': {
        target: 'https://diplom1.cloudpub.ru',
        changeOrigin: true,
        cookieDomainRewrite: '',
        rewrite: (path) => path.replace(/^\/api\/accreditation/, ''),
      },
      '^/api/dpo/': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/dpo/, ''),
      },
    },
  },
})