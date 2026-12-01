import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import Campo from '../components/Campo'
import Modal from '../components/Modal'
import PantallaAcceso from '../components/PantallaAcceso'
import { useAuth } from '../context/useAuth'
import AvisoLegal from './AvisoLegal'
import Privacidad from './Privacidad'

// Orden de los campos en pantalla: al fallar, el foco va al primero con error
const ordenCampos = ['name', 'email', 'password', 'password_confirmation', 'acepta_privacidad']

const formularioVacio = {
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
  acepta_privacidad: false,
  sitio_web: '', // honeypot: tiene que llegar vacío
}

// Registro de una cuenta nueva (RF-01)
export default function Registro() {
  const { user, registro } = useAuth()
  const navigate = useNavigate()

  const [datos, setDatos] = useState(formularioVacio)
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [cargando, setCargando] = useState(false)
  const [legal, setLegal] = useState(null) // ventana abierta: 'condiciones', 'privacidad' o ninguna

  useEffect(() => {
    document.title = 'Crear cuenta · Nectara'
  }, [])

  // Lleva el foco al primer campo con error para que se pueda corregir enseguida
  useEffect(() => {
    const primero = ordenCampos.find((campo) => errores[campo])
    if (primero) {
      document.getElementById(primero)?.focus()
    }
  }, [errores])

  // Si ya hay usuario logueado, redirige a la página principal
  if (user) {
    return <Navigate to="/" replace />
  }

  function cambiar(e) {
    const { name, type, checked, value } = e.target
    setDatos({ ...datos, [name]: type === 'checkbox' ? checked : value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrorGeneral('')

    // Las contraseñas se comparan aquí para mostrar el error junto a la repetición;
    // el servidor lo vuelve a comprobar
    if (datos.password !== datos.password_confirmation) {
      setErrores({ password_confirmation: 'Las contraseñas no coinciden.' })
      return
    }

    setErrores({})
    setCargando(true)

    try {
      await registro(datos)
      navigate('/')
    } catch (err) {
      if (err.response?.status === 422) {
        const porCampo = erroresPorCampo(err)
        setErrores(porCampo)
        // El campo trampa no se ve: su error va como mensaje general, no "revisa los campos marcados"
        setErrorGeneral(porCampo.sitio_web ?? 'Revisa los campos marcados.')
      } else {
        setErrorGeneral(mensajeDeError(err))
      }
    } finally {
      setCargando(false)
    }
  }

  return (
    <PantallaAcceso>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <h1 className="text-[28px]">Crea tu cuenta</h1>

        <Campo
          id="name"
          name="name"
          etiqueta="Nombre"
          autoComplete="name"
          required
          maxLength={255}
          value={datos.name}
          onChange={cambiar}
          error={errores.name}
        />

        <Campo
          id="email"
          name="email"
          etiqueta="Email"
          type="email"
          // username y no email: así el gestor de contraseñas guarda la clave nueva junto a este email
          autoComplete="username"
          spellCheck={false}
          required
          maxLength={255}
          value={datos.email}
          onChange={cambiar}
          error={errores.email}
        />

        <Campo
          id="password"
          name="password"
          etiqueta="Contraseña"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={datos.password}
          onChange={cambiar}
          ayuda="Mínimo 8 caracteres."
          error={errores.password}
        />

        <Campo
          id="password_confirmation"
          name="password_confirmation"
          etiqueta="Repite la contraseña"
          type="password"
          autoComplete="new-password"
          required
          value={datos.password_confirmation}
          onChange={cambiar}
          error={errores.password_confirmation}
        />

        {/* Casilla sin marcar por defecto: sin ella no se puede crear la cuenta (RGPD) */}
        <div>
          <div className="flex items-start gap-3">
            <input
              id="acepta_privacidad"
              name="acepta_privacidad"
              type="checkbox"
              required
              checked={datos.acepta_privacidad}
              onChange={cambiar}
              aria-invalid={errores.acepta_privacidad ? true : undefined}
              aria-describedby={errores.acepta_privacidad ? 'acepta_privacidad-error' : undefined}
              className="mt-0.5 size-6 shrink-0 accent-pizarra"
            />
            <label htmlFor="acepta_privacidad">
              {/* Las condiciones se aceptan (contrato); la privacidad se informa (RGPD art. 6.1.b) */}
              {/* Botones y no enlaces: el texto se lee en una ventana sin salir de aquí ni perder lo escrito.
                  Un botón dentro de la etiqueta no marca la casilla al pulsarlo */}
              Tengo 14 años o más, acepto las{' '}
              <button
                type="button"
                onClick={() => setLegal('condiciones')}
                className="font-bold text-miel-oscuro underline"
              >
                condiciones de uso
              </button>{' '}
              y he leído la{' '}
              <button
                type="button"
                onClick={() => setLegal('privacidad')}
                className="font-bold text-miel-oscuro underline"
              >
                política de privacidad
              </button>
            </label>
          </div>
          {errores.acepta_privacidad && (
            <p id="acepta_privacidad-error" className="mt-1 text-sm font-semibold text-rojo">
              {errores.acepta_privacidad}
            </p>
          )}
        </div>

        {/* Honeypot contra bots: invisible y fuera del tabulador y del lector de pantalla (aria-hidden),
            así una persona nunca lo rellena. Los bots rellenan todos los campos y el servidor los rechaza */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="sitio_web">Sitio web (déjalo vacío)</label>
          <input
            id="sitio_web"
            name="sitio_web"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={datos.sitio_web}
            onChange={cambiar}
          />
        </div>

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
          disabled={cargando}
          className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {cargando ? 'Creando la cuenta…' : 'Crear cuenta'}
        </button>
      </form>

      {/* Fuera del formulario: así ningún botón de la ventana lo envía */}
      {legal === 'condiciones' && (
        <Modal titulo="Aviso legal y condiciones de uso" onCerrar={() => setLegal(null)}>
          <AvisoLegal enVentana />
        </Modal>
      )}
      {legal === 'privacidad' && (
        <Modal titulo="Política de privacidad" onCerrar={() => setLegal(null)}>
          <Privacidad enVentana />
        </Modal>
      )}

      <p className="text-center">
        ¿Ya tienes cuenta?{' '}
        <Link to="/login" className="font-bold text-miel-oscuro underline">
          Inicia sesión
        </Link>
      </p>
    </PantallaAcceso>
  )
}
