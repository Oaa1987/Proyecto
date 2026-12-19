import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import PantallaAcceso from '../components/PantallaAcceso'
import { useAuth } from '../context/useAuth'

// Confirma el email con el enlace recibido por correo. Se confirma al pulsar el botón y no al abrir la página:
// algunos antivirus abren solos los enlaces de los correos, y confirmarían la cuenta sin que nadie lo pidiera
export default function VerificarCorreo() {
  const { user, refrescarUsuario } = useAuth()
  // Los datos firmados llegan detrás de "#", que el navegador nunca manda al servidor al abrir la página
  const [enlace] = useState(() => window.location.hash.slice(1))
  const [error, setError] = useState(
    enlace ? '' : 'El enlace está incompleto. Ábrelo desde el correo o pide uno nuevo desde la aplicación.',
  )
  const [cargando, setCargando] = useState(false)
  const [confirmado, setConfirmado] = useState(false)

  useEffect(() => {
    document.title = 'Confirmar el email · Nectara'
    // Ya está leído: se quita de la barra para que no quede a la vista ni en el historial
    window.history.replaceState(window.history.state, '', window.location.pathname)
  }, [])

  async function confirmar() {
    setError('')
    setCargando(true)

    try {
      await api.post(`/email/verificar?${enlace}`)
      setConfirmado(true)
      if (user) refrescarUsuario() // quita el aviso de email sin confirmar
    } catch (err) {
      setError(mensajeDeError(err)) // enlace caducado, demasiados intentos, sin conexión...
    } finally {
      setCargando(false)
    }
  }

  return (
    <PantallaAcceso>
      <h1 className="text-[28px]">Confirma tu email</h1>

      <p role="status" className={confirmado ? 'rounded-lg bg-white px-3 py-2 font-semibold' : 'sr-only'}>
        {confirmado && 'Email confirmado. Ya puedes usar MaIA, tu asistente de IA.'}
      </p>

      {!confirmado && (
        <>
          <p>Pulsa el botón para confirmar que este email es tuyo y poder usar MaIA, tu asistente de IA.</p>

          <p
            role="alert"
            className={
              error ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'
            }
          >
            {error}
          </p>

          <button
            type="button"
            onClick={confirmar}
            disabled={cargando || !enlace}
            className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
          >
            {cargando ? 'Confirmando…' : 'Confirmar mi email'}
          </button>
        </>
      )}

      {/* Sin sesión, "/" lleva al login (RutaPrivada) */}
      <p className="text-center">
        <Link to="/" className="font-bold text-miel-oscuro underline">
          {user ? 'Ir a Nectara' : 'Iniciar sesión'}
        </Link>
      </p>
    </PantallaAcceso>
  )
}
