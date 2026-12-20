import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // In development, send API calls to the local Express server (server.js).
  server: {
    proxy: { '/api': 'http://localhost:3000' },
  },
})
