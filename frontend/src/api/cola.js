// Cola de registros anotados sin conexión, a la espera de enviarse al servidor.
// Va en localStorage, aparte de la copia de los datos: cerrar sesión borra la copia, pero no lo que aún
// no ha llegado al servidor. La clave lleva el usuario: cada cuenta solo ve y envía lo suyo
const clave = (userId) => `pendientes-${userId}`

// Lo que se puede anotar sin conexión: POST /colmenas/7/revisiones, por ejemplo.
// El final de la ruta es también el nombre de su lista en la ficha de la colmena
const rutaDeAlta = /^\/colmenas\/(\d+)\/(revisiones|tratamientos|alimentaciones)$/

export function seEncola(ruta) {
  return rutaDeAlta.test(ruta)
}

// Cada envío: { ruta, datos, error }. error: por qué lo rechazó el servidor (no lo hay si está por enviar)
function leerCola(userId) {
  return JSON.parse(localStorage.getItem(clave(userId)) ?? '[]')
}

// Quien muestra la cola en pantalla (usePendientes) se apunta aquí para enterarse de los cambios
const oyentes = new Set()

function guardarCola(userId, cola) {
  if (cola.length > 0) localStorage.setItem(clave(userId), JSON.stringify(cola))
  else localStorage.removeItem(clave(userId))
  oyentes.forEach((oyente) => oyente())
}

// Devuelve la función para dejar de escuchar
export function alCambiarCola(oyente) {
  oyentes.add(oyente)
  window.addEventListener('storage', oyente) // los cambios hechos en otra pestaña
  return () => {
    oyentes.delete(oyente)
    window.removeEventListener('storage', oyente)
  }
}

export function textoDeCola(userId) {
  return localStorage.getItem(clave(userId))
}

export function borrarCola(userId) {
  localStorage.removeItem(clave(userId))
}

// El envío con la forma que le habría dado la API, para que las páginas lo pinten como uno más.
// Su id es el envio_id, porque el de verdad lo pondrá el servidor
function comoRegistro({ datos, error }) {
  // '' = sin rellenar; Laravel lo convierte en null
  const campos = Object.entries(datos).map(([campo, valor]) => [campo, valor === '' ? null : valor])
  return { ...Object.fromEntries(campos), id: datos.envio_id, pendiente: true, error }
}

// La cola entera, para mostrarla fuera de las fichas: de qué colmena es cada registro y de qué lista
export function registrosDeCola(texto) {
  return JSON.parse(texto ?? '[]').map((envio) => {
    const [, colmenaId, lista] = envio.ruta.match(rutaDeAlta)
    return { colmenaId, lista, registro: comoRegistro(envio) }
  })
}

// Al confirmarlo el servidor, o al descartarlo el usuario. La cola se vuelve a leer en el momento:
// mientras se enviaba se ha podido anotar otro registro
export function quitarDeCola(userId, envioId) {
  guardarCola(
    userId,
    leerCola(userId).filter(({ datos }) => datos.envio_id !== envioId),
  )
}

// Guarda el envío y devuelve el registro para mostrarlo. Si el navegador no tiene sitio, lanza un error
export function encolar(userId, ruta, datos) {
  const envio = { ruta, datos }
  guardarCola(userId, [...leerCola(userId), envio])
  return comoRegistro(envio)
}

// Añade a la ficha de una colmena (GET /colmenas/7) lo suyo que sigue en la cola
export function conPendientes(userId, ruta, data) {
  const [, id] = ruta.match(/^\/colmenas\/(\d+)$/) ?? []
  if (!id) return data

  const ficha = { ...data }
  for (const envio of leerCola(userId)) {
    const [, colmenaId, lista] = envio.ruta.match(rutaDeAlta)
    if (colmenaId === id) ficha[lista] = [comoRegistro(envio), ...ficha[lista]]
  }
  return ficha
}

let enviando = false

// Envía la cola, del más antiguo al más nuevo, con enviar(envio). Cada uno sale de la cola solo cuando el
// servidor lo confirma. Devuelve true si algo ha cambiado en ella
export async function enviarCola(userId, enviar) {
  if (enviando) return false
  enviando = true
  let haCambiado = false

  try {
    for (const envio of leerCola(userId)) {
      if (envio.error) continue
      const { envio_id: envioId } = envio.datos
      try {
        await enviar(envio)
        quitarDeCola(userId, envioId)
        haCambiado = true
      } catch (err) {
        const { status, data } = err.response ?? {}
        if (status === 404 || status === 422) {
          // Repetirlo daría lo mismo: se conserva con el motivo, para no perder lo anotado
          const error = status === 404 ? 'La colmena ya no existe.' : Object.values(data.errors)[0][0]
          guardarCola(
            userId,
            leerCola(userId).map((otro) => (otro.datos.envio_id === envioId ? { ...otro, error } : otro)),
          )
          haCambiado = true
        } else if (!(status >= 500)) {
          break // sin red, sesión caducada, cuenta bloqueada o demasiadas peticiones: ya se enviará
        }
      }
    }
  } finally {
    enviando = false
  }
  return haCambiado
}
