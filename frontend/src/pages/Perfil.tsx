import { useEffect, useState, type SubmitEvent } from 'react'
import { isAxiosError } from 'axios'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import Campo, { type EventoCampo } from '../components/Campo'
import Modal from '../components/Modal'
import MenuAcciones from '../components/MenuAcciones'
import { useAuth } from '../context/useAuth'
import api from '../api/client'
import { formatearFecha } from '../datos/revisiones'

const claseBotonPrincipal =
  'min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]'
const claseBotonCancelar =
  'min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5 md:min-h-[52px]'

// Datos de la cuenta, solo para leer. Salen del usuario de la sesión: al guardar cambios se actualizan solos
function DatosCuenta() {
  const { user: conSesion, refrescarUsuario } = useAuth()
  // ! : Perfil solo se pinta dentro de <RutaPrivada>, que ya exige sesión
  const user = conSesion!

  // Al entrar, los contadores de la cuenta gratis al día (usos de MaIA, apiarios y colmenas)
  useEffect(() => {
    refrescarUsuario()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- solo al entrar

  return (
    <section className="mt-4 max-w-xl rounded-xl bg-white p-4 shadow-sm">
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
        <dt className="font-bold text-gris">Tipo de cuenta</dt>
        <dd>{user.rol === 'admin' ? 'Administrador' : user.plan === 'premium' ? 'Premium' : 'Gratuita'}</dd>
        {/* null en premium (sin límite); undefined si la sesión guardada es de antes de existir el contador */}
        {user.rol !== 'admin' && user.usos_ia_restantes != null && (
          <>
            <dt className="font-bold text-gris">Usos de MaIA</dt>
            <dd>Te quedan {user.usos_ia_restantes} de 10</dd>
          </>
        )}
        {/* Topes de la cuenta gratis (StoreApiarioRequest y StoreColmenaRequest) */}
        {user.rol !== 'admin' && user.plan === 'gratis' && user.colmenas_count != null && (
          <>
            <dt className="font-bold text-gris">Apiarios</dt>
            <dd>{user.apiarios_count} de 1</dd>
            <dt className="font-bold text-gris">Colmenas</dt>
            <dd>{user.colmenas_count} de 20</dd>
          </>
        )}
      </dl>
    </section>
  )
}

// Cambia el nombre y el email (RF-04). Empieza con los datos actuales y pide la contraseña para confirmar
type PropsFicha = { onHecho: (mensaje: string) => void; onCancelar: () => void }

function EditarPerfil({ onHecho, onCancelar }: PropsFicha) {
  const { user: conSesion, actualizarPerfil } = useAuth()
  // ! : Perfil solo se pinta dentro de <RutaPrivada>, que ya exige sesión
  const user = conSesion!
  const [datos, setDatos] = useState({ name: user.name, email: user.email, current_password: '' })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  function cambiar(e: EventoCampo) {
    setDatos({ ...datos, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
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
      onHecho('Cambios guardados.')
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 422) {
        setErrores(erroresPorCampo(err))
      } else {
        setMensaje(mensajeDeError(err))
      }
      setCargando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
      <Campo
        id="password-confirmar"
        name="current_password"
        etiqueta="Contraseña"
        type="password"
        required
        // Es para confirmar que eres tú: si el navegador la rellenara, cualquiera con la sesión abierta podría
        // cambiar el email. Chrome y Firefox no hacen caso de "off" en contraseñas; "new-password" sí lo evita
        autoComplete="new-password"
        ayuda="Para confirmar que eres tú."
        value={datos.current_password}
        onChange={cambiar}
        error={errores.current_password}
      />
      {/* role="status": el lector de pantalla lo lee sin interrumpir */}
      <p role="status" className={mensaje ? 'text-sm font-semibold' : 'sr-only'}>
        {mensaje}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={cargando} className={claseBotonPrincipal}>
          {cargando ? 'Guardando…' : 'Guardar cambios'}
        </button>
        <button type="button" onClick={onCancelar} className={claseBotonCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

// Cambia la contraseña (RF-05). Las sesiones abiertas en otros dispositivos se cierran; esta sigue abierta
function CambiarContrasena({ onHecho, onCancelar }: PropsFicha) {
  const [datos, setDatos] = useState({ current_password: '', password: '', password_confirmation: '' })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  function cambiar(e: EventoCampo) {
    setDatos({ ...datos, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrores({})
    setMensaje('')
    setCargando(true)
    try {
      await api.put('/user/password', datos)
      // La ficha se cierra y las contraseñas desaparecen con ella
      onHecho('Contraseña cambiada. Se ha cerrado la sesión en tus otros dispositivos.')
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 422) {
        setErrores(erroresPorCampo(err))
      } else {
        setMensaje(mensajeDeError(err))
      }
      setCargando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={cargando} className={claseBotonPrincipal}>
          {cargando ? 'Guardando…' : 'Cambiar contraseña'}
        </button>
        <button type="button" onClick={onCancelar} className={claseBotonCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

// Borra la cuenta y todos sus datos (RF-07). Pide la contraseña porque no se puede deshacer
function EliminarCuenta({ onCancelar }: Pick<PropsFicha, 'onCancelar'>) {
  const { eliminarCuenta } = useAuth()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <p className="text-gris">
        Se borrarán tu cuenta y todos tus apiarios, colmenas, historial e inventario. No se puede deshacer.
      </p>
      <Campo
        id="password-eliminar"
        etiqueta="Contraseña"
        type="password"
        required
        // Igual que al cambiar el email: borrar la cuenta exige escribir la contraseña, no que la ponga el navegador
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <p
        role="alert"
        className={error ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'}
      >
        {error}
      </p>
      {/* Mismo orden que al borrar un apiario o una colmena: Cancelar primero */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={onCancelar} className={claseBotonCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          disabled={cargando}
          className="min-h-12 rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {cargando ? 'Eliminando…' : 'Eliminar mi cuenta'}
        </button>
      </div>
    </form>
  )
}

// Página del perfil: los datos de la cuenta y, en "Editar perfil", cambiarlos o eliminar la cuenta
export default function Perfil() {
  // Qué ficha emergente está abierta: 'datos', 'contrasena', 'eliminar' o null
  const [modal, setModal] = useState<'datos' | 'contrasena' | 'eliminar' | null>(null)
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    document.title = 'Perfil · Nectara'
  }, [])

  function cerrarModal() {
    setModal(null)
  }

  // Al guardar, la ficha se cierra y el resultado queda escrito en la página
  function hecho(mensaje: string) {
    cerrarModal()
    setAviso(mensaje)
  }

  function abrir(cual: 'datos' | 'contrasena' | 'eliminar') {
    setAviso('')
    setModal(cual)
  }

  const acciones = [
    { texto: 'Cambiar nombre o email', onClick: () => abrir('datos') },
    { texto: 'Cambiar contraseña', onClick: () => abrir('contrasena') },
    { texto: 'Eliminar mi cuenta', peligro: true, onClick: () => abrir('eliminar') },
  ]

  return (
    <>
      {/* Título a la izquierda y "Editar perfil" a la derecha, como en las fichas de apiario y colmena */}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <h1 className="text-[28px]">Mi perfil</h1>
        <MenuAcciones texto="Editar perfil" acciones={acciones} />
      </div>

      {aviso && (
        <p role="status" className="mt-4 max-w-xl rounded-lg bg-white px-3 py-2 font-semibold shadow-sm">
          {aviso}
        </p>
      )}

      <DatosCuenta />

      {modal === 'datos' && (
        <Modal titulo="Cambiar nombre o email" onCerrar={cerrarModal}>
          <EditarPerfil onHecho={hecho} onCancelar={cerrarModal} />
        </Modal>
      )}
      {modal === 'contrasena' && (
        <Modal titulo="Cambiar contraseña" onCerrar={cerrarModal}>
          <CambiarContrasena onHecho={hecho} onCancelar={cerrarModal} />
        </Modal>
      )}
      {modal === 'eliminar' && (
        <Modal titulo="Eliminar mi cuenta" onCerrar={cerrarModal}>
          <EliminarCuenta onCancelar={cerrarModal} />
        </Modal>
      )}
    </>
  )
}
