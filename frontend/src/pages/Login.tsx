import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { mensajeDeError } from '../api/errores'
import { leerEmailRecordado } from '../api/sesion'
import Campo from '../components/Campo'
import PantallaAcceso from '../components/PantallaAcceso'
import { useAuth } from '../context/useAuth'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  // Si la última vez se marcó "Recuérdame", el email ya viene escrito y la casilla marcada
  const [email, setEmail] = useState(leerEmailRecordado)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [recordar, setRecordar] = useState(() => leerEmailRecordado() !== '')

  useEffect(() => {
    document.title = 'Iniciar sesión · Nectara'
  }, [])

  // Si ya hay sesión, no tiene sentido mostrar el login
  if (user) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setCargando(true)

    try {
      await login(email, password, recordar)
      navigate('/')
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setCargando(false)
    }
  }

  // El error del login afecta a los dos campos: no se dice cuál falla, por seguridad
  const marcaError = {
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? 'error-login' : undefined,
  }

  return (
    <PantallaAcceso>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <h1 className="text-[28px]">Inicia sesión</h1>

        <Campo
          id="email"
          etiqueta="Email"
          type="email"
          // username y no email: es el valor que reconocen los gestores de contraseñas para emparejar email y clave
          autoComplete="username"
          spellCheck={false}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          {...marcaError}
        />

        <Campo
          id="password"
          etiqueta="Contraseña"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          {...marcaError}
        />

        {/* Sin marcar por defecto: en un equipo compartido la sesión no debe quedarse abierta */}
        <div className="flex items-center gap-3">
          <input
            id="recordar"
            type="checkbox"
            checked={recordar}
            onChange={(e) => setRecordar(e.target.checked)}
            className="size-6 shrink-0 accent-pizarra"
          />
          <label htmlFor="recordar">Recuérdame en este dispositivo</label>
        </div>

        {/* role="alert" hace que el lector de pantalla lea el error en cuanto aparece */}
        <p
          id="error-login"
          role="alert"
          className={error ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'}
        >
          {error}
        </p>

        <button
          type="submit"
          disabled={cargando}
          className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {cargando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      <p className="text-center">
        <Link to="/contrasena-olvidada" className="font-bold text-miel-oscuro underline">
          ¿Has olvidado la contraseña?
        </Link>
      </p>

      <p className="text-center">
        ¿No tienes cuenta?{' '}
        <Link to="/registro" className="font-bold text-miel-oscuro underline">
          Regístrate
        </Link>
      </p>
    </PantallaAcceso>
  )
}
