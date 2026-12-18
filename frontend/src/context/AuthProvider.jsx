import { useEffect, useState } from 'react'
import api, { descargarCopia } from '../api/client'
import { borrarCola } from '../api/cola'
import { actualizarUsuario, borrarSesion, guardarSesion, leerSesion } from '../api/sesion'
import { AuthContext } from './authContext'

// Guarda quién ha iniciado sesión y lo comparte con toda la aplicación
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => leerSesion().user)

  // Al abrir la app con una sesión guardada, se piden los datos al servidor: si han nombrado admin
  // a esta cuenta (o ha cambiado su email), el menú lo refleja sin cerrar sesión. Si el token ha
  // caducado, el 401 lo recoge client.js y lleva al login; sin conexión, se queda lo guardado
  useEffect(() => {
    if (leerSesion().token) {
      refrescarUsuario()
      descargarCopia()
    }
  }, [])

  // También tras usar MaIA: así el contador de usos de la cuenta gratis se ve al día
  function refrescarUsuario() {
    return api
      .get('/user')
      .then(({ data }) => {
        actualizarUsuario(data)
        setUser(data)
      })
      .catch(() => {})
  }

  // Tanto el login como el registro devuelven { user, token }
  function iniciarSesion(data, recordar) {
    guardarSesion(data, recordar)
    setUser(data.user)
    descargarCopia()
  }

  async function login(email, password, recordar) {
    const { data } = await api.post('/login', { email, password, recordar })
    iniciarSesion(data, recordar)
  }

  // Tras registrarse, la sesión dura lo que la pestaña; "recuérdame" se elige al iniciar sesión
  async function registro(datos) {
    const { data } = await api.post('/register', datos)
    iniciarSesion(data, false)
  }

  async function logout() {
    try {
      await api.post('/logout')
    } finally {
      borrarSesion()
      setUser(null)
    }
  }
  // Guarda nombre y email (RF-04). Sin try: si hay errores 422, llegan al formulario
  async function actualizarPerfil(datos) {
    const { data } = await api.put('/user', datos)
    actualizarUsuario(data) // en el navegador, para que sobreviva a una recarga
    setUser(data) // en React, para que se vea ya (también en el menú)
  }

  // Sin try/finally: si la contraseña es incorrecta, la sesión sigue y el error llega al formulario
  async function eliminarCuenta(password) {
    await api.delete('/user', { data: { password } })
    borrarCola(user.id) // sin cuenta, lo que quedara por enviar ya no tiene destino
    borrarSesion()
    setUser(null)
  }

  return (
    <AuthContext.Provider
      value={{ user, login, registro, logout, actualizarPerfil, eliminarCuenta, refrescarUsuario }}
    >
      {children}
    </AuthContext.Provider>
  )
}
