import assert from 'node:assert/strict'
import { test } from 'node:test'
import { leerUltimoAcceso, recordarAcceso } from './ultimoAcceso.js'

test('recuerda la última pantalla de acceso e ignora las demás rutas', () => {
  assert.equal(leerUltimoAcceso(), '/login')

  recordarAcceso('/registro')
  recordarAcceso('/privacidad')
  recordarAcceso('/cookies')
  assert.equal(leerUltimoAcceso(), '/registro')

  recordarAcceso('/login')
  assert.equal(leerUltimoAcceso(), '/login')
})
