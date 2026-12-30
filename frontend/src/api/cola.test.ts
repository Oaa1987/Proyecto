import assert from 'node:assert/strict'
import test, { beforeEach } from 'node:test'
import {
  alCambiarCola,
  borrarCola,
  conPendientes,
  encolar,
  enviarCola,
  quitarDeCola,
  registrosDeCola,
  seEncola,
  textoDeCola,
} from './cola.ts'

// localStorage de mentira, en memoria. as Storage: solo tiene los tres métodos que usa cola.ts
beforeEach(() => {
  const guardado = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (clave) => guardado.get(clave) ?? null,
    setItem: (clave, valor) => void guardado.set(clave, valor),
    removeItem: (clave) => void guardado.delete(clave),
  } as Storage
})

const ruta = '/colmenas/7/revisiones'
const ficha: { id: number; revisiones: { id: number | string; error?: string }[] } = {
  id: 7,
  revisiones: [{ id: 1 }],
}
const ids = (userId: number) => conPendientes(userId, '/colmenas/7', ficha).revisiones.map(({ id }) => id)
const fallo = (status?: number, data?: unknown) =>
  Object.assign(new Error(), { response: status && { status, data } })

test('solo se encolan las revisiones, tratamientos y alimentaciones nuevos de una colmena', () => {
  for (const alta of [ruta, '/colmenas/7/tratamientos', '/colmenas/7/alimentaciones']) {
    assert.equal(seEncola(alta), true, alta)
  }
  // La última es el alta en varias colmenas a la vez: no lleva envio_id y repetirla duplicaría los datos
  const otras = ['/revisiones/3', '/colmenas/7', '/colmenas/7/reinas', '/asistente/revision']
  for (const otra of [...otras, '/apiarios/3/tratamientos']) {
    assert.equal(seEncola(otra), false, otra)
  }
})

test('cada registro va a la lista de su tipo', () => {
  const vacia = { id: 7, revisiones: [], tratamientos: [], alimentaciones: [] }
  encolar(1, '/colmenas/7/tratamientos', { envio_id: 't' })
  encolar(1, '/colmenas/7/alimentaciones', { envio_id: 'a' })
  const conTodo = conPendientes(1, '/colmenas/7', vacia)
  assert.deepEqual(conTodo.revisiones, [])
  assert.deepEqual(
    conTodo.tratamientos.map(({ id }) => id),
    ['t'],
  )
  assert.deepEqual(
    conTodo.alimentaciones.map(({ id }) => id),
    ['a'],
  )
})

test('lo encolado sale en la ficha de su colmena, y solo a su usuario', () => {
  const registro = encolar(1, ruta, { envio_id: 'a', fecha: '2026-12-18', cuadros_cria: '' })
  assert.equal(registro.pendiente, true)
  assert.equal(registro.cuadros_cria, null)

  assert.deepEqual(ids(1), ['a', 1])
  assert.deepEqual(ids(2), [1])
  const otra = { id: 8, revisiones: [] }
  assert.deepEqual(conPendientes(1, '/colmenas/8', otra), otra)
  assert.deepEqual(conPendientes(1, '/apiarios', [ficha]), [ficha])
})

test('se envía en orden y sale de la cola, sin perder lo anotado mientras tanto', async () => {
  encolar(1, ruta, { envio_id: 'a' })
  encolar(1, ruta, { envio_id: 'b' })
  const enviados: string[] = []
  const cambio = await enviarCola(1, async ({ datos }) => {
    if (enviados.length === 0) encolar(1, ruta, { envio_id: 'c' })
    enviados.push(datos.envio_id)
  })
  assert.equal(cambio, true)
  assert.deepEqual(enviados, ['a', 'b'])
  assert.deepEqual(ids(1), ['c', 1])
})

test('dos envíos a la vez no mandan lo mismo dos veces', async () => {
  encolar(1, ruta, { envio_id: 'a' })
  let veces = 0
  const enviar = async () => void veces++
  await Promise.all([enviarCola(1, enviar), enviarCola(1, enviar)])
  assert.equal(veces, 1)
})

test('sin red, con la sesión caducada o con demasiadas peticiones se para y no se pierde nada', async () => {
  encolar(1, ruta, { envio_id: 'a' })
  encolar(1, ruta, { envio_id: 'b' })
  for (const status of [undefined, 401, 403, 429]) {
    let veces = 0
    const cambio = await enviarCola(1, async () => {
      veces++
      throw fallo(status)
    })
    assert.equal(cambio, false)
    assert.equal(veces, 1, `status ${status}`)
  }
  assert.deepEqual(ids(1), ['b', 'a', 1])
})

test('lo rechazado se conserva con su motivo, no se repite y no frena al resto', async () => {
  for (const id of ['a', 'b', 'c', 'd']) encolar(1, ruta, { envio_id: id })
  const respuestas: Record<string, Error> = {
    a: fallo(422, { errors: { fecha: ['La fecha no es válida.'] } }),
    b: fallo(404),
    c: fallo(500),
  }
  await enviarCola(1, async ({ datos }) => {
    if (respuestas[datos.envio_id]) throw respuestas[datos.envio_id]
  })
  const { revisiones } = conPendientes(1, '/colmenas/7', ficha)
  assert.deepEqual(
    revisiones.map(({ id, error }) => [id, error]),
    [
      ['c', undefined],
      ['b', 'La colmena ya no existe.'],
      ['a', 'La fecha no es válida.'],
      [1, undefined],
    ],
  )

  const repetidos: string[] = []
  await enviarCola(1, async ({ datos }) => void repetidos.push(datos.envio_id))
  assert.deepEqual(repetidos, ['c'])
})

test('descartar quita solo ese registro y avisa a quien muestra la cola', () => {
  globalThis.window = new EventTarget() as Window & typeof globalThis
  encolar(1, ruta, { envio_id: 'a' })
  encolar(1, '/colmenas/8/tratamientos', { envio_id: 'b' })
  let avisos = 0
  const dejarDeEscuchar = alCambiarCola(() => avisos++)

  quitarDeCola(1, 'a')
  const quedan = registrosDeCola(textoDeCola(1))
  assert.deepEqual(
    quedan.map(({ colmenaId, lista, registro }) => [colmenaId, lista, registro.id]),
    [['8', 'tratamientos', 'b']],
  )
  assert.equal(avisos, 1)

  dejarDeEscuchar()
  quitarDeCola(1, 'b')
  assert.equal(avisos, 1)
  assert.deepEqual(registrosDeCola(textoDeCola(1)), [])
})

test('al eliminar la cuenta se borra su cola', () => {
  encolar(1, ruta, { envio_id: 'a' })
  borrarCola(1)
  assert.deepEqual(ids(1), [1])
})
