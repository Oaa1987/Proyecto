import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setImmediate } from 'node:timers'
import vm from 'node:vm'

// Ejecuta sw.js con un navegador de mentira: una caché en memoria y la red que diga cada prueba
function arrancar(fetch, cachesPrevias = []) {
  const almacenes = new Map(cachesPrevias.map((nombre) => [nombre, new Map()]))
  const manejadores = {}
  const caches = {
    open: async (nombre) => {
      if (!almacenes.has(nombre)) almacenes.set(nombre, new Map())
      const guardado = almacenes.get(nombre)
      return {
        addAll: async (rutas) => rutas.forEach((ruta) => guardado.set(ruta.url ?? ruta, 'copia guardada')),
        match: async (ruta) => guardado.get(ruta),
      }
    },
    keys: async () => [...almacenes.keys()],
    delete: async (nombre) => almacenes.delete(nombre),
  }
  const self = {
    __ARCHIVOS__: ['/assets/index-1.js'],
    __VERSION__: 'nueva',
    location: { origin: 'https://nectara.es' },
    addEventListener: (tipo, manejador) => (manejadores[tipo] = manejador),
  }
  class Request {
    constructor(url) {
      this.url = url
    }
  }
  // La espera de 5 segundos se cumple al momento, pero después de una red que responde bien
  const setTimeout = (avisar) => setImmediate(avisar)
  vm.runInNewContext(readFileSync(new URL('./sw.js', import.meta.url), 'utf8'), {
    self,
    caches,
    fetch,
    Request,
    URL,
    setTimeout,
  })

  return {
    almacenes,
    // Para install y activate: espera a que termine el trabajo
    async lanzar(tipo) {
      let trabajo
      manejadores[tipo]({ waitUntil: (promesa) => (trabajo = promesa) })
      await trabajo
    },
    // undefined si el service worker no interviene y la petición sigue su camino normal
    pedir(ruta, { mode = 'cors', method = 'GET' } = {}) {
      let respuesta
      const request = { url: new URL(ruta, 'https://nectara.es').href, mode, method }
      manejadores.fetch({ request, respondWith: (promesa) => (respuesta = promesa) })
      return respuesta
    },
  }
}

const sinRed = async () => {
  throw new TypeError('Failed to fetch')
}

test('con red, la página viene siempre de la red y no de la copia', async () => {
  const sw = arrancar(async () => 'página nueva')
  await sw.lanzar('install')
  assert.equal(await sw.pedir('/apiarios', { mode: 'navigate' }), 'página nueva')
})

test('sin red, cualquier página abre la copia guardada', async () => {
  const sw = arrancar(sinRed)
  await sw.lanzar('install')
  assert.equal(await sw.pedir('/colmenas/3', { mode: 'navigate' }), 'copia guardada')
})

test('si la red no contesta a tiempo, abre la copia guardada', async () => {
  const sw = arrancar(() => new Promise(() => {}))
  await sw.lanzar('install')
  assert.equal(await sw.pedir('/', { mode: 'navigate' }), 'copia guardada')
})

test('sin red, los archivos de la app salen de la copia', async () => {
  const sw = arrancar(sinRed)
  await sw.lanzar('install')
  assert.equal(await sw.pedir('/assets/index-1.js'), 'copia guardada')
})

test('no toca la API, los envíos, los archivos de otra versión ni otros dominios', () => {
  const sw = arrancar(sinRed)
  assert.equal(sw.pedir('/api/apiarios'), undefined)
  assert.equal(sw.pedir('/api/login', { method: 'POST' }), undefined)
  assert.equal(sw.pedir('/assets/index-viejo.js'), undefined)
  assert.equal(sw.pedir('https://otra.es/assets/index-1.js'), undefined)
})

test('al activarse borra las copias de versiones anteriores y solo esas', async () => {
  const sw = arrancar(sinRed, ['nectara-app-vieja', 'otra-cosa'])
  await sw.lanzar('install')
  await sw.lanzar('activate')
  assert.deepEqual([...sw.almacenes.keys()], ['otra-cosa', 'nectara-app-nueva'])
})
