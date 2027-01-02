import { useEffect, useState, type SubmitEvent } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import { leerEmailRecordado } from '../api/sesion'
import Campo from '../components/Campo'
import PantallaAcceso from '../components/PantallaAcceso'
import abeja from '../assets/abeja-duda.svg'

// Pide el correo con el enlace para elegir una contraseña nueva
export default function OlvidarContrasena() {
  const [email, setEmail] = useState(leerEmailRecordado)
  const [enviado, setEnviado] = useState(false)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    document.title = 'Recuperar la contraseña · Nectara'
  }, [])

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setEnviado(false)
    setCargando(true)

    try {
      await api.post('/password/olvidada', { email })
      setEnviado(true)
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setCargando(false)
    }
  }

  return (
    <PantallaAcceso>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Decorativa: alt vacío; width/height evitan saltos */}
        <img src={abeja} alt="" width="260" height="190" className="mx-auto w-44 md:w-52" />
        <h1 className="text-[28px]">Recupera tu contraseña</h1>
        <p>Escribe el email de tu cuenta y te enviaremos un enlace para elegir una contraseña nueva.</p>

        <Campo
          id="email"
          etiqueta="Email"
          type="email"
          autoComplete="username"
          spellCheck={false}
          required
          maxLength={255}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'error-olvidar' : undefined}
        />

        <p
          id="error-olvidar"
          role="alert"
          className={error ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'}
        >
          {error}
        </p>

        {/* "Si hay una cuenta": no se confirma, para que nadie averigüe qué emails están registrados */}
        <p role="status" className={enviado ? 'rounded-lg bg-white px-3 py-2 font-semibold' : 'sr-only'}>
          {enviado &&
            'Si hay una cuenta con ese email, recibirás el enlace en unos minutos. Caduca en 60 minutos. Mira también en la carpeta de spam.'}
        </p>

        <button
          type="submit"
          disabled={cargando}
          className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {cargando ? 'Enviando…' : 'Enviar enlace'}
        </button>
      </form>

      <p className="text-center">
        <Link to="/login" className="font-bold text-miel-oscuro underline">
          Volver a iniciar sesión
        </Link>
      </p>
    </PantallaAcceso>
  )
}
