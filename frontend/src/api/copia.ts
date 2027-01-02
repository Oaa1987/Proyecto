// Copia de los datos del usuario en el navegador, para ver apiarios y colmenas sin conexión.
// Se guarda entera, tal como la devuelve GET /copia, y cada pantalla saca de ella su parte.
// Va en la Cache API y no en localStorage, que solo admite unos 5 MB.
// El prefijo no es nectara-app-: así sw.js no la borra al cambiar de versión
import type { Apiario, Colmena } from '../tipos'

// GET /copia devuelve cada apiario con sus colmenas y el historial de cada una
export type ApiarioCopia = Apiario & { colmenas: Colmena[] }

const CACHE = 'nectara-datos'
// La clave lleva el usuario: nadie puede ver la copia de otra cuenta del mismo navegador
const clave = (userId: number | undefined) => `/copia/${userId}`

export async function guardarCopia(userId: number, apiarios: ApiarioCopia[]): Promise<void> {
  const cache = await caches.open(CACHE)
  await cache.put(clave(userId), new Response(JSON.stringify(apiarios)))
}

export async function borrarCopia(): Promise<void> {
  await caches.delete(CACHE)
}

// Lo que habría contestado la API a esa ruta, o undefined si no está en la copia
export async function leerDeCopia(
  userId: number | undefined,
  ruta: string,
): Promise<ApiarioCopia | ApiarioCopia[] | Colmena | undefined> {
  const [, recurso, id, resto] = ruta.match(/^\/(apiarios|colmenas)(?:\/(\d+))?(.*)$/) ?? []
  if (!recurso || resto) return undefined

  const cache = await caches.open(CACHE)
  const apiarios: ApiarioCopia[] | undefined = await (await cache.match(clave(userId)))?.json()
  if (!apiarios) return undefined

  if (recurso === 'apiarios') {
    return id ? apiarios.find((apiario) => apiario.id === Number(id)) : apiarios
  }
  for (const { id: apiarioId, nombre, colmenas } of apiarios) {
    const colmena = colmenas.find((colmena) => colmena.id === Number(id))
    // La ficha de la colmena lleva su apiario para el enlace de vuelta
    if (colmena) return { ...colmena, apiario: { id: apiarioId, nombre } }
  }
  return undefined
}
