import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Vite reenvía /api a Laravel: así el móvil solo necesita llegar al puerto de Vite
    proxy: { '/api/': 'http://127.0.0.1:8000' },
  },
})
