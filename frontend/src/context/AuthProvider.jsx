import { useState } from 'react'
import api from '../api/client'
import { AuthContext } from './authContext'

// Guarda quién ha iniciado sesión y lo comparte con toda la aplicación
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const guardado = sessionStorage.getItem('user')
    return guardado ? JSON.parse(guardado) : null
  })

  async function login(email, password) {
    const { data } = await api.post('/login', { email, password })
    sessionStorage.setItem('token', data.token)
    sessionStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)
  }

  async function logout() {
    try {
      await api.post('/logout')
    } finally {
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('user')
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
