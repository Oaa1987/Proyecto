import { useEffect, useState, type SubmitEvent } from 'react'
import { isAxiosError } from 'axios'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import Campo from '../components/Campo'
import PantallaAcceso from '../components/PantallaAcceso'

// El token y el email llegan detrás de "#": el navegador nunca manda esa parte al servidor,
// así que el token no queda en los registros de acceso
function leerEnlace() {
  const datos = new URLSearchParams(window.location.hash.slice(1))
  return { token: datos.get('token') ?? '', email: datos.get('email') ?? '' }
}

// Elige una contraseña nueva con el enlace recibido por correo
export default function RestablecerContrasena() {
  const [{ token, email }] = useState(leerEnlace)
  const [password, setPassword] = useState('')
  const [repetida, setRepetida] = useState('')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState(
    token && email ? '' : 'El enlace está incompleto. Ábrelo desde el correo o pide uno nuevo.',
  )
  const [cargando, setCargando] = useState(false)
  const [cambiada, setCambiada] = useState(false)

  useEffect(() => {
    document.title = 'Contraseña nueva · Nectara'
    // Ya está leído: se quita de la barra para que no quede a la vista ni en el historial
    window.history.replaceState(window.history.state, '', window.location.pathname)
  }, [])

  // Lleva el foco al campo con error para que se pueda corregir enseguida
  useEffect(() => {
    document.getElementById(Object.keys(errores)[0])?.focus()
  }, [errores])

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorGeneral('')

    if (password !== repetida) {
      setErrores({ password_confirmation: 'Las contraseñas no coinciden.' })
      return
    }

    setErrores({})
    setCargando(true)

    try {
      await api.post('/password/restablecer', { token, email, password, password_confirmation: repetida })
      setCambiada(true)
    } catch (err) {
      const deContrasena = isAxiosError(err) && err.response?.status === 422 && erroresPorCampo(err).password
      if (deContrasena) {
        setErrores({ password: deContrasena })
      } else {
        setErrorGeneral(mensajeDeError(err)) // enlace caducado, demasiados intentos, sin conexión...
      }
    } finally {
      setCargando(false)
    }
  }

  return (
    <PantallaAcceso>
      <h1 className="text-[28px]">Elige una contraseña nueva</h1>

      <p role="status" className={cambiada ? 'rounded-lg bg-white px-3 py-2 font-semibold' : 'sr-only'}>
        {cambiada && 'Contraseña cambiada. Hemos cerrado tu sesión en todos los dispositivos.'}
      </p>

      {!cambiada && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Solo lectura: dice de qué cuenta es, y el gestor de contraseñas guarda la clave junto a este email */}
          {email && (
            <Campo id="email" etiqueta="Email" type="email" autoComplete="username" readOnly value={email} />
          )}

          <Campo
            id="password"
            etiqueta="Contraseña nueva"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            ayuda="Mínimo 8 caracteres."
            error={errores.password}
          />

          <Campo
            id="password_confirmation"
            etiqueta="Repite la contraseña nueva"
            type="password"
            autoComplete="new-password"
            required
            value={repetida}
            onChange={(e) => setRepetida(e.target.value)}
            error={errores.password_confirmation}
          />

          <p
            role="alert"
            className={
              errorGeneral ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'
            }
          >
            {errorGeneral}
          </p>

          <button
            type="submit"
            disabled={cargando || !token || !email}
            className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
          >
            {cargando ? 'Guardando…' : 'Cambiar contraseña'}
          </button>
        </form>
      )}

      <p className="text-center">
        <Link
          to={cambiada ? '/login' : '/contrasena-olvidada'}
          className="font-bold text-miel-oscuro underline"
        >
          {cambiada ? 'Iniciar sesión' : 'Pedir otro enlace'}
        </Link>
      </p>
    </PantallaAcceso>
  )
}
