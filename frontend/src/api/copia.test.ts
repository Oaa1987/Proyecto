import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import { borrarCopia, guardarCopia, leerDeCopia, type ApiarioCopia } from './copia.ts'

// Cache API de mentira, en memoria. as unknown as: solo tiene lo que usa copia.ts
beforeEach(() => {
  const almacenes = new Map<string, Map<RequestInfo | URL, Response>>()
  globalThis.caches = {
    open: async (nombre: string) => {
      if (!almacenes.has(nombre)) almacenes.set(nombre, new Map())
      const guardado = almacenes.get(nombre)!
      return {
        put: async (ruta: RequestInfo | URL, respuesta: Response) => void guardado.set(ruta, respuesta),
        match: async (ruta: RequestInfo | URL) => guardado.get(ruta)?.clone(),
      }
    },
    delete: async (nombre: string) => almacenes.delete(nombre),
  } as unknown as CacheStorage
})

const colmena = { id: 7, codigo: 'S-01', revisiones: [{ id: 1 }] }
// as: solo los campos que mira copia.ts
const apiarios = [
  { id: 2, nombre: 'Do Souto', colmenas_count: 0, colmenas: [] },
  { id: 3, nombre: 'La Solana', colmenas_count: 1, colmenas: [colmena] },
] as ApiarioCopia[]

test('de la copia salen la lista, la ficha del apiario y la de la colmena con su apiario', async () => {
  await guardarCopia(1, apiarios)
  assert.deepEqual(await leerDeCopia(1, '/apiarios'), apiarios)
  assert.deepEqual(await leerDeCopia(1, '/apiarios/3'), apiarios[1])
  assert.deepEqual(await leerDeCopia(1, '/colmenas/7'), {
    ...colmena,
    apiario: { id: 3, nombre: 'La Solana' },
  })
})

test('lo que no está en la copia es undefined', async () => {
  await guardarCopia(1, apiarios)
  for (const ruta of ['/colmenas/99', '/apiarios/99', '/apiarios/3/tratamientos', '/resumen', '/colmenas']) {
    assert.equal(await leerDeCopia(1, ruta), undefined, ruta)
  }
})

test('otro usuario no ve la copia, y al borrarla no queda nada', async () => {
  await guardarCopia(1, apiarios)
  assert.equal(await leerDeCopia(2, '/apiarios'), undefined)
  await borrarCopia()
  assert.equal(await leerDeCopia(1, '/apiarios'), undefined)
})
