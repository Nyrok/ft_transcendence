import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const DEFAULT_PORT = 5173

export default defineConfig(({ mode }) => {
  // DEV_PORT comes from the shell or from .env.local (see .env.example).
  const port = Number(loadEnv(mode, process.cwd(), '').DEV_PORT) || DEFAULT_PORT
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port,
      strictPort: true,
      // A port under 1024 only opens without root when listening on every interface.
      host: port < 1024,
      // Same origin as the backend (../backend, port 3000), so the session cookie just works.
      proxy: {
        '/api': 'http://localhost:3000',
        '/ws': { target: 'ws://localhost:3000', ws: true },
      },
    },
  }
})
