import { isAxiosError, type AxiosError } from 'axios'

// Lo que contesta Laravel cuando algo falla: message en 403 y 503, errors por campo en 422
export type ErrorApi = AxiosError<{ message?: string; errors?: Record<string, string[]> }>

// Traduce un error de la API a un mensaje para el usuario.
// muestran el error junto a cada campo usan antes erroresPorCampo(err)
export function mensajeDeError(err: unknown): string {
  // Lo que no viene de axios (un fallo del propio código) no tiene respuesta: se trata como sin conexión
  if (!isAxiosError(err)) return 'No se pudo conectar con el servidor.'
  const { status, data } = (err as ErrorApi).response ?? {}

  if (status === 422) {
    return Object.values(data!.errors!)[0][0]
  }
  if (status === 429) {
    return 'Demasiados intentos. Espera un minuto y vuelve a probar.'
  }
  if (status === 503) {
    return data?.message || 'El servicio no está disponible ahora mismo.'
  }
  if (status === 403) {
    return data?.message || 'Tu cuenta está bloqueada.'
  }
  // El servidor está, pero no contesta a tiempo: se acaba el timeout de axios o el de Cloud corta con 504
  if (err.code === 'ECONNABORTED' || status === 504) {
    return 'El servidor está tardando demasiado en responder. Inténtalo de nuevo en unos minutos.'
  }
  return 'No se pudo conectar con el servidor.'
}

// Laravel devuelve { campo: [mensajes] } en un 422: nos quedamos con el primero de cada campo
export function erroresPorCampo(err: unknown): Record<string, string> {
  const porCampo: Record<string, string> = {}
  for (const [campo, mensajes] of Object.entries((err as ErrorApi).response!.data.errors!)) {
    porCampo[campo] = mensajes[0]
  }
  return porCampo
}
