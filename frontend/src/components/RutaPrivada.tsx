import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

// Si no hay sesión iniciada, redirige al login
export default function RutaPrivada({ children }: { children: ReactNode }) {
  const { user } = useAuth()

  return user ? children : <Navigate to="/login" replace />
}
