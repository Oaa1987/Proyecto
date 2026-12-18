import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Genera dist/sw.js con la lista de archivos del build: sus nombres cambian en cada versión
const serviceWorker = {
  name: 'nectara-service-worker',
  apply: 'build',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      // .woff es el formato antiguo de las fuentes: los navegadores con service worker usan .woff2
      const archivos = Object.keys(bundle)
        .filter((nombre) => nombre.startsWith('assets/') && !nombre.endsWith('.woff'))
        .map((nombre) => `/${nombre}`)
        .sort()
      const version = createHash('sha256').update(archivos.join()).digest('hex').slice(0, 8)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: readFileSync(new URL('./src/sw.js', import.meta.url), 'utf8')
          .replace('self.__ARCHIVOS__', JSON.stringify(archivos))
          .replace('self.__VERSION__', JSON.stringify(version)),
      })
    },
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), serviceWorker],
  server: {
    // Vite reenvía /api a Laravel: así el móvil solo necesita llegar al puerto de Vite
    proxy: { '/api/': 'http://127.0.0.1:8000' },
  },
})
