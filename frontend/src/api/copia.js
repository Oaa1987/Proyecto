// Copia de los datos del usuario en el navegador, para ver apiarios y colmenas sin conexión.
// Se guarda entera, tal como la devuelve GET /copia, y cada pantalla saca de ella su parte.
// Va en la Cache API y no en localStorage, que solo admite unos 5 MB.
// El prefijo no es nectara-app-: así sw.js no la borra al cambiar de versión
const CACHE = 'nectara-datos'
// La clave lleva el usuario: nadie puede ver la copia de otra cuenta del mismo navegador
const clave = (userId) => `/copia/${userId}`

export async function guardarCopia(userId, apiarios) {
  const cache = await caches.open(CACHE)
  await cache.put(clave(userId), new Response(JSON.stringify(apiarios)))
}

export async function borrarCopia() {
  await caches.delete(CACHE)
}

// Lo que habría contestado la API a esa ruta, o undefined si no está en la copia
export async function leerDeCopia(userId, ruta) {
  const [, recurso, id, resto] = ruta.match(/^\/(apiarios|colmenas)(?:\/(\d+))?(.*)$/) ?? []
  if (!recurso || resto) return undefined

  const cache = await caches.open(CACHE)
  const apiarios = await (await cache.match(clave(userId)))?.json()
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
