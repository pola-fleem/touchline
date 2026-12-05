import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
const proxy = {
  '/api/espn': {
    target: 'https://site.api.espn.com',
    changeOrigin: true,
    rewrite: requestPath => {
      const [pathname, search = ''] = requestPath.split('?')
      if (pathname !== '/api/espn') return requestPath
      const params = new URLSearchParams(search)
      const endpoint = params.get('path')
      params.delete('path')
      return `/${endpoint}${params.size ? `?${params}` : ''}`
    },
  },
}
export default defineConfig({ base: './', plugins: [react(), tailwindcss()], server: { proxy }, preview: { proxy } })
