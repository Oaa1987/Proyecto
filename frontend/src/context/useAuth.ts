import { useContext } from 'react'
import { AuthContext, type ValorAuth } from './authContext'

export function useAuth(): ValorAuth {
  const valor = useContext(AuthContext)
  // Así cada componente recibe el valor sin tener que comprobar null
  if (!valor) {
    throw new Error('useAuth se usa fuera de <AuthProvider>')
  }
  return valor
}
