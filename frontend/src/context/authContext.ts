import { createContext } from 'react'
import type { Usuario } from '../tipos'

// Lo que se manda al crear la cuenta (incluye el campo trampa sitio_web, que llega vacío)
export interface DatosRegistro {
  name: string
  email: string
  password: string
  password_confirmation: string
  acepta_privacidad: boolean
  sitio_web: string
}

export interface DatosPerfil {
  name: string
  email: string
  current_password: string
}

// Lo que AuthProvider comparte con toda la aplicación
export interface ValorAuth {
  user: Usuario | null
  login(email: string, password: string, recordar: boolean): Promise<void>
  registro(datos: DatosRegistro): Promise<void>
  logout(): Promise<void>
  actualizarPerfil(datos: DatosPerfil): Promise<void>
  eliminarCuenta(password: string): Promise<void>
  refrescarUsuario(): Promise<void>
}

// null solo fuera de AuthProvider; useAuth avisa si pasa
export const AuthContext = createContext<ValorAuth | null>(null)
