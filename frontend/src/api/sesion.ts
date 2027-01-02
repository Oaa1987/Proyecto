// Dónde vive la sesión (token y usuario) en el navegador:
// - sessionStorage: se borra al cerrar la pestaña (lo normal)
// - localStorage: se conserva al cerrar el navegador ("Recuérdame en este dispositivo")
// Solo se usa uno de los dos a la vez
import type { Usuario } from '../tipos'
import { borrarCopia } from './copia'

interface Sesion {
  token: string | null
  user: Usuario | null
}

export function leerSesion(): Sesion {
  const almacen = localStorage.getItem('token') ? localStorage : sessionStorage
  const user = almacen.getItem('user')
  return {
    token: almacen.getItem('token'),
    user: user ? JSON.parse(user) : null,
  }
}

// Si se eligió "Recuérdame": solo entonces se guardan datos para verlos sin conexión
export function sesionRecordada(): boolean {
  return localStorage.getItem('token') !== null
}

export function guardarSesion({ token, user }: { token: string; user: Usuario }, recordar: boolean): void {
  borrarSesion() // por si quedaba una sesión anterior en el otro almacén
  const almacen = recordar ? localStorage : sessionStorage
  almacen.setItem('token', token)
  almacen.setItem('user', JSON.stringify(user))

  // "Recuérdame" también rellena el email en el próximo inicio de sesión.
  // No se borra al cerrar sesión: solo al entrar con la casilla desmarcada
  if (recordar) {
    localStorage.setItem('email', user.email)
  } else {
    localStorage.removeItem('email')
  }
}

export function leerEmailRecordado(): string {
  return localStorage.getItem('email') ?? ''
}

// Borra también la copia de los datos: nadie debe verlos tras cerrar la sesión.
// Devuelve la promesa de ese borrado, para quien vaya a salir de la página justo después
export function borrarSesion(): Promise<void> {
  for (const almacen of [sessionStorage, localStorage]) {
    almacen.removeItem('token')
    almacen.removeItem('user')
  }
  // catch: sin HTTPS no existe la Cache API, y entonces tampoco hay copia que borrar
  return borrarCopia().catch(() => {})
}

// Tras editar el perfil: cambia el usuario guardado sin tocar el token.
// Se escribe en el mismo almacén que eligió el login (localStorage si "Recuérdame", si no sessionStorage)
export function actualizarUsuario(user: Usuario): void {
  const almacen = localStorage.getItem('token') ? localStorage : sessionStorage
  almacen.setItem('user', JSON.stringify(user))

  // Si el login recordaba el email, que recuerde el nuevo
  if (localStorage.getItem('email')) {
    localStorage.setItem('email', user.email)
  }
}
