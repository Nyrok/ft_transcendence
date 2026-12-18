import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Backend from ../backend (npm run dev, port 3000), same origin so the session cookie just works.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Port 80 only opens without root when listening on every interface.
    port: 80,
    strictPort: true,
    host: true,
    proxy: {
      '/api': 'http://localhost:3000',
      '/ws': { target: 'ws://localhost:3000', ws: true },
    },
  },
})
