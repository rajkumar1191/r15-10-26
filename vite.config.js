import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Forward /api/* to the auth server (server/auth-server.js).
    // Same origin for the browser -> no CORS setup, and the httpOnly
    // refresh-token cookie is sent automatically.
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
})
