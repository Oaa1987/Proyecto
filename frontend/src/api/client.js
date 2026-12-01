import axios from 'axios'
import { borrarSesion, leerSesion } from './sesion'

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

// Si el token ya no vale o ya no está (401), cerramos sesión y volvemos al login.
// No se mira si queda token: si el usuario borra los datos del sitio con la página abierta,
// el token desaparece pero React sigue mostrando la sesión. El login fallido da 422, no 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname !== '/login') {
      borrarSesion()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

export default api
