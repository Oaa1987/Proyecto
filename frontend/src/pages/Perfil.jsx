import { useEffect, useState } from 'react'
import { mensajeDeError } from '../api/errores'
import Campo from '../components/Campo'
import { useAuth } from '../context/useAuth'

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
    setCargando(true)
    try {
      await actualizarPerfil(datos)
      setMensaje('Cambios guardados.')
    } catch (err) {
      if (err.response?.status === 422) {
        // Laravel devuelve { campo: [mensajes] }: mostramos el primero de cada campo
        const porCampo = {}
        for (const [campo, mensajes] of Object.entries(err.response.data.errors)) {
          porCampo[campo] = mensajes[0]
        }
        setErrores(porCampo)
      } else {
        setMensaje(mensajeDeError(err))
      }
    } finally {
      setCargando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-4 rounded-xl bg-white p-4 shadow-sm">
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
  )
}

// Borra la cuenta y todos sus datos (RF-07). Pide la contraseña porque no se puede deshacer
function EliminarCuenta() {
  const { eliminarCuenta } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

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
    <details className="mt-6 max-w-xl rounded-xl bg-white p-4 shadow-sm">
      <summary className="cursor-pointer py-2">
        <h2 className="inline text-xl">Eliminar cuenta</h2>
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
          className="min-h-12 rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {cargando ? 'Eliminando…' : 'Eliminar mi cuenta'}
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

      <EditarPerfil />
      <EliminarCuenta />
    </>
  )
}
