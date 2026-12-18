import axios from 'axios'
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
  return config
})

// Los cambios en estos datos dejan vieja la copia sin conexión
const cambiaLaCopia = /^\/(apiarios|colmenas|revisiones|tratamientos|alimentaciones|reinas)\b/
let descargaPendiente

// Si el token ya no vale o ya no está (401), cerramos sesión y volvemos al login.
// No se mira si queda token: si el usuario borra los datos del sitio con la página abierta,
// el token desaparece pero React sigue mostrando la sesión. El login fallido da 422, no 401
api.interceptors.response.use(
  (response) => {
    if (response.config.method !== 'get' && cambiaLaCopia.test(response.config.url)) {
      // Se espera un poco: varios cambios seguidos hacen una sola descarga
      clearTimeout(descargaPendiente)
      descargaPendiente = setTimeout(descargarCopia, 2000)
    }
    return response
  },
  async (error) => {
    if (error.response?.status === 401 && window.location.pathname !== '/login') {
      await borrarSesion()
      window.location.href = '/login'
    }
    // Sin respuesta = sin red o demasiado lenta: se contesta con la copia, y las páginas no notan la diferencia
    if (!error.response && error.config?.method === 'get') {
      const data = await leerDeCopia(leerSesion().user?.id, error.config.url).catch(() => undefined)
      if (data) return { data }
    }
    return Promise.reject(error)
  },
)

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
