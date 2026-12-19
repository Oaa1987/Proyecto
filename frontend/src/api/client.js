import axios from 'axios'
import { conPendientes, encolar, enviarCola, seEncola } from './cola'
import { guardarCopia, leerDeCopia } from './copia'
import { borrarSesion, leerSesion, sesionRecordada } from './sesion'

// Cliente HTTP para hablar con la API de Laravel
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000, // si la API no responde en 10 s, la petición falla y se muestra el error
  headers: { Accept: 'application/json' },
})

// Añade el token a cada petición si el usuario ha iniciado sesión
api.interceptors.request.use((config) => {
  const { token } = leerSesion()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  // Un identificador por envío: si hay que repetirlo, el servidor sabe que es el mismo y no lo guarda dos veces
  if (config.method === 'post' && seEncola(config.url)) {
    config.data = { envio_id: crypto.randomUUID?.(), ...config.data }
  }
  return config
})

// Los cambios en estos datos dejan vieja la copia sin conexión
const cambiaLaCopia = /^\/(apiarios|colmenas|revisiones|tratamientos|alimentaciones|reinas)\b/
let descargaPendiente

// Para el aviso de AvisoSinConexion: si lo que se ve ha venido de la copia o del servidor
const avisarCopia = (deCopia) => window.dispatchEvent(new CustomEvent('copia', { detail: deCopia }))

// Si el token ya no vale o ya no está (401), cerramos sesión y volvemos al login.
// No se mira si queda token: si el usuario borra los datos del sitio con la página abierta,
// el token desaparece pero React sigue mostrando la sesión. El login fallido da 422, no 401.
// Al elegir contraseña nueva o confirmar el email tampoco se redirige: con una sesión caducada se perdería el enlace del correo
const sinRedirigir = ['/login', '/restablecer-contrasena', '/verificar-correo']
api.interceptors.response.use(
  (response) => {
    if (response.config.method !== 'get' && cambiaLaCopia.test(response.config.url)) {
      // Se espera un poco: varios cambios seguidos hacen una sola descarga
      clearTimeout(descargaPendiente)
      descargaPendiente = setTimeout(descargarCopia, 2000)
    }
    if (response.config.method === 'get') {
      response.data = conPendientes(leerSesion().user?.id, response.config.url, response.data)
      // GET /copia se pide por detrás: no cambia lo que ya está en pantalla
      if (response.config.url !== '/copia') avisarCopia(false)
      enviarPendientes() // el servidor contesta: buen momento para mandarle lo anotado sin conexión
    }
    return response
  },
  async (error) => {
    if (error.response?.status === 401 && !sinRedirigir.includes(window.location.pathname)) {
      await borrarSesion()
      window.location.href = '/login'
    }
    // Un 404 o un 500 también demuestran que hay conexión
    if (error.response && error.config.method === 'get' && error.config.url !== '/copia') avisarCopia(false)
    // Sin respuesta = sin red o demasiado lenta: se contesta con la copia. Las páginas no notan la diferencia
    if (!error.response && error.config?.method === 'get') {
      const userId = leerSesion().user?.id
      const data = await leerDeCopia(userId, error.config.url).catch(() => undefined)
      if (data) {
        avisarCopia(true)
        return { data: conPendientes(userId, error.config.url, data) }
      }
    }
    const data = guardarParaDespues(error)
    if (data) return { data }
    return Promise.reject(error)
  },
)

// Un alta que no ha llegado al servidor (o no se sabe) se guarda en la cola, y la página recibe el registro como
// si se hubiera guardado. Como la copia, solo con "Recuérdame"; sin él, sigue saliendo el error de siempre
function guardarParaDespues({ config, response }) {
  const sinServidor = !response || [502, 503, 504].includes(response.status)
  if (!sinServidor || config?.method !== 'post' || config.reenvio || !seEncola(config.url)) return undefined

  const datos = JSON.parse(config.data)
  if (!sesionRecordada() || !datos.envio_id) return undefined
  try {
    return encolar(leerSesion().user.id, config.url, datos)
  } catch {
    return undefined // sin sitio en el navegador: que se vea el error y no se pierda el formulario
  }
}

// Manda lo que se anotó sin conexión y avisa con el evento 'pendientes' si algo ha cambiado.
// Se llama cuando el servidor contesta a cualquier consulta y cuando el navegador recupera la red
async function enviarPendientes() {
  const { token, user } = leerSesion()
  if (!user) return
  const haCambiado = await enviarCola(user.id, async ({ ruta, datos }) => {
    // Si mientras tanto ha entrado otra cuenta, lo de esta no se envía con su token
    if (leerSesion().token !== token) throw new Error('La sesión ha cambiado')
    await api.post(ruta, datos, { reenvio: true })
  })
  if (haCambiado) window.dispatchEvent(new Event('pendientes'))
}
window.addEventListener('online', enviarPendientes)

// Guarda en el navegador los apiarios y colmenas del usuario, para verlos sin conexión.
// Si falla no se avisa: se queda la copia anterior y se repite al abrir la app o en el próximo cambio
export async function descargarCopia() {
  const { token, user } = leerSesion()
  if (!sesionRecordada() || user?.rol === 'admin') return
  try {
    const { data } = await api.get('/copia', { timeout: 30000 })
    // Si mientras tanto se ha cerrado la sesión, no se guarda nada
    if (leerSesion().token === token) await guardarCopia(user.id, data)
  } catch {
    // sin red, o sin sitio en el navegador
  }
}

export default api
