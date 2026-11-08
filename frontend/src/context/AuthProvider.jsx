import { useState } from 'react'
import api from '../api/client'
import { borrarSesion, guardarSesion, leerSesion } from '../api/sesion'
import { AuthContext } from './authContext'

// Guarda quién ha iniciado sesión y lo comparte con toda la aplicación
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => leerSesion().user)

  // Tanto el login como el registro devuelven { user, token }
  function iniciarSesion(data, recordar) {
    guardarSesion(data, recordar)
    setUser(data.user)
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

  // Sin try/finally: si la contraseña es incorrecta, la sesión sigue y el error llega al formulario
  async function eliminarCuenta(password) {
    await api.delete('/user', { data: { password } })
    borrarSesion()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, registro, logout, eliminarCuenta }}>
      {children}
    </AuthContext.Provider>
  )
}
