import { useEffect, useState } from 'react'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import Campo from '../components/Campo'
import { useAuth } from '../context/useAuth'
import api from '../api/client'
import { formatearFecha } from '../datos/revisiones'

// Datos de la cuenta, solo para leer. Salen del usuario de la sesión: al guardar cambios se actualizan solos
function DatosCuenta() {
  const { user } = useAuth()

  return (
    <section className="max-w-xl rounded-xl bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-xl">Datos de la cuenta</h2>
      {/* <dl>: lista de pares "dato: valor"; el lector de pantalla los lee emparejados */}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
        <dt className="font-bold text-gris">Nombre</dt>
        <dd>{user.name}</dd>
        <dt className="font-bold text-gris">Email</dt>
        <dd className="break-all">{user.email}</dd>
        <dt className="font-bold text-gris">Cuenta creada</dt>
        {/* created_at llega con hora ("2026-10-23T10:00:00Z"): formatearFecha solo quiere la fecha */}
        <dd>{formatearFecha(user.created_at.slice(0, 10))}</dd>
      </dl>
    </section>
  )
}

// Cambia el nombre y el email (RF-04). Empieza con los datos actuales del usuario
function EditarPerfil() {
  const { user, actualizarPerfil } = useAuth()
  const [datos, setDatos] = useState({ name: user.name, email: user.email })
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  function cambiar(e) {
    setDatos({ ...datos, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrores({})
    setMensaje('')
    // Si no ha cambiado nada, no molestamos al servidor
    if (datos.name.trim() === user.name && datos.email.trim() === user.email) {
      setMensaje('No hay cambios que guardar.')
      return
    }
    setCargando(true)
    try {
      await actualizarPerfil(datos)
      setMensaje('Cambios guardados.')
    } catch (err) {
      if (err.response?.status === 422) {
        setErrores(erroresPorCampo(err))
      } else {
        setMensaje(mensajeDeError(err))
      }
    } finally {
      setCargando(false)
    }
  }

  return (
    <details className="mt-6 max-w-xl rounded-xl bg-white p-4 shadow-sm">
      <summary className="cursor-pointer py-2">
        <h2 className="inline text-xl">Cambiar nombre o email</h2>
      </summary>
      <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-4">
        <Campo
          id="name"
          name="name"
          etiqueta="Nombre"
          required
          maxLength={255}
          autoComplete="name"
          value={datos.name}
          onChange={cambiar}
          error={errores.name}
        />
        <Campo
          id="email"
          name="email"
          etiqueta="Email"
          type="email"
          required
          maxLength={255}
          autoComplete="email"
          value={datos.email}
          onChange={cambiar}
          error={errores.email}
        />
        {/* role="status": el lector de pantalla lee "Cambios guardados" sin interrumpir */}
        <p role="status" className={mensaje ? 'text-sm font-semibold' : 'sr-only'}>
          {mensaje}
        </p>
        <button
          type="submit"
          disabled={cargando}
          className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {cargando ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </form>
    </details>
  )
}

// Cambia la contraseña (RF-05). Las sesiones abiertas en otros dispositivos se cierran; esta sigue abierta
function CambiarContrasena() {
  const vacio = { current_password: '', password: '', password_confirmation: '' }
  const [datos, setDatos] = useState(vacio)
  const [errores, setErrores] = useState({})
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  function cambiar(e) {
    setDatos({ ...datos, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrores({})
    setMensaje('')
    setCargando(true)
    try {
      await api.put('/user/password', datos)
      setDatos(vacio) // las contraseñas no se quedan escritas en el formulario
      setMensaje('Contraseña cambiada. Se ha cerrado la sesión en tus otros dispositivos.')
    } catch (err) {
      if (err.response?.status === 422) {
        setErrores(erroresPorCampo(err))
      } else {
        setMensaje(mensajeDeError(err))
      }
    } finally {
      setCargando(false)
    }
  }

  return (
    <details className="mt-6 max-w-xl rounded-xl bg-white p-4 shadow-sm">
      <summary className="cursor-pointer py-2">
        <h2 className="inline text-xl">Cambiar contraseña</h2>
      </summary>

      <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-4">
        <Campo
          id="current_password"
          name="current_password"
          etiqueta="Contraseña actual"
          type="password"
          required
          autoComplete="current-password"
          value={datos.current_password}
          onChange={cambiar}
          error={errores.current_password}
        />
        <Campo
          id="password-nueva"
          name="password"
          etiqueta="Contraseña nueva"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          ayuda="Al menos 8 caracteres."
          value={datos.password}
          onChange={cambiar}
          error={errores.password}
        />
        <Campo
          id="password_confirmation"
          name="password_confirmation"
          etiqueta="Repite la contraseña nueva"
          type="password"
          required
          autoComplete="new-password"
          value={datos.password_confirmation}
          onChange={cambiar}
        />
        <p role="status" className={mensaje ? 'text-sm font-semibold' : 'sr-only'}>
          {mensaje}
        </p>
        <button
          type="submit"
          disabled={cargando}
          className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {cargando ? 'Guardando…' : 'Cambiar contraseña'}
        </button>
      </form>
    </details>
  )
}

// Borra la cuenta y todos sus datos (RF-07). Pide la contraseña porque no se puede deshacer
function EliminarCuenta() {
  const { eliminarCuenta } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  const [abierto, setAbierto] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      // Si va bien, el usuario pasa a null y RutaPrivada lleva al login: este componente desaparece
      await eliminarCuenta(password)
    } catch (err) {
      setError(mensajeDeError(err))
      setCargando(false)
    }
  }

  return (
    // <details> abre y cierra sin estado propio, y ya funciona con teclado y lector de pantalla
    // Mismo aspecto que "Eliminar apiario" y "Eliminar colmena"
    <details
      className="group mt-6 max-w-xl"
      onToggle={(e) => {
        setAbierto(e.currentTarget.open)
        // Al abrir, el cursor va directo a la contraseña (autoFocus no sirve: el campo ya existe cerrado)
        if (e.currentTarget.open) {
          document.getElementById('password-eliminar').focus()
        }
      }}
    >
      <summary className="flex min-h-12 w-fit cursor-pointer items-center rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95">
        {/* Con flex el navegador no pinta el triángulo: lo ponemos y gira al abrir */}
        <span aria-hidden="true" className="mr-2 text-xs transition-transform group-open:rotate-90">
          ▶
        </span>
        {abierto ? 'Cerrar' : 'Eliminar mi cuenta'}
      </summary>

      <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-4">
        <p className="text-gris">
          Se borrarán tu cuenta y todos tus apiarios, colmenas e historial. No se puede deshacer.
        </p>
        <Campo
          id="password-eliminar"
          etiqueta="Contraseña"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <p
          role="alert"
          className={error ? 'rounded-lg bg-[#f8e1df] px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'}
        >
          {error}
        </p>
        <button
          type="submit"
          disabled={cargando}
          className="min-h-12 self-start rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95 disabled:opacity-60"
        >
          {cargando ? 'Eliminando…' : 'Confirmar'}
        </button>
      </form>
    </details>
  )
}

// Página del perfil. Editar datos y eliminar cuenta.
export default function Perfil() {
  useEffect(() => {
    document.title = 'Perfil · Nectara'
  }, [])

  return (
    <>
      <h1 className="mb-4 text-[28px]">Mi perfil</h1>
      <DatosCuenta />
      <EditarPerfil />
      <CambiarContrasena />
      <EliminarCuenta />
    </>
  )
}
