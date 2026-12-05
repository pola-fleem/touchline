import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
const proxy = { '/espn': { target: 'https://site.api.espn.com', changeOrigin: true, rewrite: p => p.replace(/^\/espn/, '') } }
export default defineConfig({ base: './', plugins: [react(), tailwindcss()], server: { proxy }, preview: { proxy } })
