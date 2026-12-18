// Service worker: un programa que el navegador ejecuta aparte de la página y que ve pasar sus peticiones.
// Guarda una copia de la app (no de los datos) para que Nectara se abra sin red.
// vite.config.js rellena estos dos valores en cada build
const ARCHIVOS = self.__ARCHIVOS__
const CACHE = `nectara-app-${self.__VERSION__}`

// Al instalarse descarga la app entera. Si falla un archivo, falla todo y sigue la versión anterior:
// así la página y sus archivos guardados son siempre del mismo despliegue
self.addEventListener('install', (evento) => {
  evento.waitUntil(
    // reload: la página se pide al servidor, sin pasar por la caché normal del navegador
    caches.open(CACHE).then((cache) => cache.addAll([new Request('/', { cache: 'reload' }), ...ARCHIVOS])),
  )
})

// Se activa cuando ya no queda ninguna pestaña con la versión anterior: entonces se borra su copia
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) => nombres.filter((nombre) => nombre.startsWith('nectara-app-') && nombre !== CACHE))
      .then((viejas) => Promise.all(viejas.map((nombre) => caches.delete(nombre)))),
  )
})

self.addEventListener('fetch', (evento) => {
  const { request } = evento
  const { origin, pathname } = new URL(request.url)
  if (request.method !== 'GET' || origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    evento.respondWith(pedirPagina(request))
  } else if (ARCHIVOS.includes(pathname)) {
    // Su nombre cambia si cambia el contenido: la copia nunca se queda antigua
    evento.respondWith(copia(pathname).then((guardado) => guardado ?? fetch(request)))
  }
})

// Primero la red, para no enseñar una versión vieja después de un despliegue. La copia solo se usa sin red
// o si tarda más de 5 segundos (en el campo suele haber cobertura, pero muy mala)
async function pedirPagina(request) {
  const espera = new Promise((_, rechazar) => setTimeout(() => rechazar(new Error('Red lenta')), 5000))
  try {
    return await Promise.race([fetch(request), espera])
  } catch (error) {
    const guardada = await copia('/')
    if (guardada) return guardada
    throw error
  }
}

async function copia(ruta) {
  const cache = await caches.open(CACHE)
  return cache.match(ruta)
}
