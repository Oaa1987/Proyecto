import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Fuentes servidas desde la propia app (sin pedirlas a Google, por el RGPD)
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/nunito/latin-400.css'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/latin-700.css'
import './index.css'
import App from './App'

// !: el <div id="root"> está siempre en index.html
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Copia de la app para abrirla sin red (src/sw.js). Solo en la versión compilada: con npm run dev estorbaría.
// ?v= lleva el nombre de este archivo, que cambia en cada versión: Cloudflare guarda los .js hasta 4 horas
// y sin él podría entregar el sw.js anterior. Si falla, la app funciona igual, pero solo con red
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const version = new URL(import.meta.url).pathname
  navigator.serviceWorker.register(`/sw.js?v=${encodeURIComponent(version)}`).catch(() => {})
}
