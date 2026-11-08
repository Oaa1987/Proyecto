import { useEffect, useState } from 'react'
import { mensajeDeError } from '../api/errores'
import Campo from '../components/Campo'
import { useAuth } from '../context/useAuth'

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
    <form onSubmit={handleSubmit} className="mt-6 flex max-w-xl flex-col gap-4 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-xl">Eliminar cuenta</h2>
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
  )
}

// Datos de la cuenta. El usuario ya está en el contexto desde el login, así que no hace falta pedirlo a la API
export default function Perfil() {
  const { user } = useAuth()

  useEffect(() => {
    document.title = 'Perfil · Nectara'
  }, [])

  return (
    <>
      <h1 className="mb-4 text-[28px]">Mi perfil</h1>

      <div className="rounded-xl bg-white p-4 shadow-sm">
        <p>
          <strong>Nombre:</strong> {user.name}
        </p>
        <p>
          <strong>Email:</strong> {user.email}
        </p>
      </div>

      <EliminarCuenta />
    </>
  )
}
