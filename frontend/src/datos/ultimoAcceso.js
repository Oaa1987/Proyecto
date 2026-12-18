// Última pantalla de acceso visitada (/login o /registro), para que las páginas legales vuelvan a ella.
// Solo en memoria: no guarda nada en el navegador. Al recargar la página se vuelve al inicio de sesión
let ultimoAcceso = '/login'

export function recordarAcceso(ruta) {
  if (ruta === '/login' || ruta === '/registro') ultimoAcceso = ruta
}

export function leerUltimoAcceso() {
  return ultimoAcceso
}
