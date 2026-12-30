import { useEffect, useState } from 'react'
import { MailWarning } from 'lucide-react'
import { isAxiosError } from 'axios'
import api from '../api/client'
import { useAuth } from '../context/useAuth'

// Franja sobre el contenido mientras el email está sin confirmar, con el botón para recibir otro enlace
export default function AvisoEmail() {
  const { user, refrescarUsuario } = useAuth()
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState('')

  // El enlace del correo se abre en otra pestaña: al volver a esta, se mira si ya está confirmado
  useEffect(() => {
    const alVolver = () => document.visibilityState === 'visible' && refrescarUsuario()
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [refrescarUsuario])

  async function reenviar() {
    setEnviando(true)
    setResultado('')

    try {
      await api.post('/email/reenviar')
      // Si ya estaba confirmado (p. ej. desde el móvil), no se envía nada: al refrescar, la franja desaparece
      await refrescarUsuario()
      setResultado('Correo enviado. Mira también en la carpeta de spam.')
    } catch (err) {
      // Mensajes propios: aquí el límite es por hora, y un 500 es que ha fallado el envío
      setResultado(
        isAxiosError(err) && err.response?.status === 429
          ? 'Ya has pedido varios correos. Espera una hora y vuelve a probar.'
          : 'No se pudo enviar el correo. Inténtalo de nuevo en unos minutos.',
      )
    } finally {
      setEnviando(false)
    }
  }

  // Solo se pinta con sesión iniciada; sin usuario no hay email que confirmar
  if (!user) {
    return null
  }

  return (
    <div className="flex shrink-0 items-start gap-2 bg-miel-claro px-4 py-1 text-base text-miel-oscuro md:px-8 print:hidden">
      <MailWarning className="mt-3 size-5 shrink-0" aria-hidden="true" />
      <div className="flex min-w-0 flex-wrap items-center gap-x-4">
        {/* break-words: un email largo no ensancha la página en el móvil */}
        <p className="min-w-0 py-2.5 break-words">
          Para usar MaIA, confirma tu email con el enlace del correo enviado a <strong>{user.email}</strong>.
        </p>
        <button
          type="button"
          onClick={reenviar}
          disabled={enviando}
          className="-mx-2 min-h-11 rounded-lg px-2 font-bold underline hover:bg-pizarra/5 disabled:opacity-60"
        >
          {enviando ? 'Enviando…' : 'Reenviar correo'}
        </button>
        <p role="status" className={resultado ? 'py-2.5 font-semibold' : 'sr-only'}>
          {resultado}
        </p>
      </div>
    </div>
  )
}
