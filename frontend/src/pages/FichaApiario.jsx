import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { mensajeDeError } from '../api/errores'
import { ArrowLeft } from 'lucide-react'
import api from '../api/client'
import { estadosColmena, tiposColmena } from '../datos/colmenas'
import FormularioColmena from '../components/FormularioColmena'
import FormularioApiario from '../components/FormularioApiario'
import FormularioTratamiento from '../components/FormularioTratamiento'
import Campo from '../components/Campo'

// Enlace de vuelta al listado, arriba de la ficha y en la pantalla de error
function VolverAApiarios() {
  return (
    <Link
      to="/apiarios"
      className="-mx-2 mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-gris hover:bg-pizarra/5 hover:text-pizarra"
    >
      <ArrowLeft size={20} aria-hidden="true" />
      Mis apiarios
    </Link>
  )
}

// Ficha de un apiario con sus colmenas (RF-10)
export default function FichaApiario() {
  const { id } = useParams()
  const [apiario, setApiario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [editando, setEditando] = useState(false)
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const [errorBorrar, setErrorBorrar] = useState('')
  const [borrando, setBorrando] = useState(false)
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false)
  const [tratando, setTratando] = useState(false)
  const [seleccionadas, setSeleccionadas] = useState([]) // ids de las colmenas marcadas
  const [avisoTratamiento, setAvisoTratamiento] = useState('')

  useEffect(() => {
    api
      .get(`/apiarios/${id}`)
      .then(({ data }) => {
        setApiario(data)
        document.title = `${data.nombre} · Nectara`
      })
      .catch((err) => {
        // El backend responde 404 si no existe o si es de otro usuario
        setError(err.response?.status === 404 ? 'Este apiario no existe.' : 'No se pudo cargar el apiario.')
      })
      .finally(() => setCargando(false))
  }, [id]) // [id]: si cambia la URL, vuelve a pedir el apiario

  // El formulario la llama con la colmena recién guardada: la añadimos sin volver a pedir el apiario
  function anadirColmena(colmena) {
    // Objeto y array nuevos: si solo hiciéramos push, React no vería el cambio y no repintaría
    setApiario({ ...apiario, colmenas: [...apiario.colmenas, colmena] })
  }

  // Marca o desmarca una colmena. Array nuevo con filter o [...]: React necesita un objeto nuevo para repintar
  function marcar(colmenaId) {
    setSeleccionadas(
      seleccionadas.includes(colmenaId)
        ? seleccionadas.filter((id) => id !== colmenaId)
        : [...seleccionadas, colmenaId],
    )
  }

  function tratamientoRegistrado(creados) {
    setTratando(false)
    setSeleccionadas([])
    setAvisoTratamiento(
      `Tratamiento registrado en ${creados.length} ${creados.length === 1 ? 'colmena' : 'colmenas'}.`,
    )
  }

  async function borrarApiario(e) {
    e.preventDefault() // sin esto, el <form> recargaría la página
    setErrorBorrar('')
    setBorrando(true)
    try {
      await api.delete(`/apiarios/${apiario.id}`, { data: { password } })
      navigate('/apiarios') // el apiario ya no existe: volvemos al listado
    } catch (err) {
      setErrorBorrar(mensajeDeError(err))
      setBorrando(false)
    }
  }

  // Mientras carga o si falla, apiario es null: hay que salir antes de leer apiario.nombre
  if (cargando) {
    return <p className="text-gris">Cargando...</p>
  }

  if (error) {
    return (
      <>
        <VolverAApiarios />
        <p className="text-rojo">{error}</p>
      </>
    )
  }
  // Una colmena muerta o vendida no se trata
  const tratables = apiario.colmenas.filter((colmena) => !['muerta', 'vendida'].includes(colmena.estado))
  const todasMarcadas = tratables.length > 0 && seleccionadas.length === tratables.length

  return (
    <>
      <VolverAApiarios />

      {editando ? (
        <>
          <h1 className="mb-4 text-[28px]">Editar apiario</h1>
          <FormularioApiario
            inicial={{
              nombre: apiario.nombre,
              ubicacion: apiario.ubicacion ?? '',
              descripcion: apiario.descripcion ?? '',
            }}
            textoBoton="Guardar cambios"
            enviar={(datos) => api.put(`/apiarios/${apiario.id}`, datos)}
            onGuardado={(actualizado) => {
              setApiario({ ...apiario, ...actualizado })
              setEditando(false)
            }}
            onCancelar={() => setEditando(false)}
          />
        </>
      ) : (
        <>
          <h1 className="text-[28px]">{apiario.nombre}</h1>
          {apiario.ubicacion && <p className="text-gris">📍 {apiario.ubicacion}</p>}
          {apiario.descripcion && <p className="mt-2">{apiario.descripcion}</p>}
          {/* gap-3 separa los botones; flex-wrap los pone uno debajo del otro si no caben en el móvil */}
          {/* items-start: sin él, flex estira los botones hasta la altura del <details> */}
          <div className="mt-4 mb-4 flex flex-wrap items-start gap-3">
            <button
              type="button"
              onClick={() => setEditando(true)}
              className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
            >
              Editar apiario
            </button>
            {/* Con el formulario abierto se oculta: se cierra con su botón Cancelar */}
            {!mostrarFormulario && (
              <button
                type="button"
                onClick={() => setMostrarFormulario(true)}
                className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
              >
                Añadir colmena
              </button>
            )}
            {!tratando && tratables.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTratando(true)
                  setAvisoTratamiento('')
                }}
                className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
              >
                Tratar varias colmenas
              </button>
            )}
            <Link
              to={`/apiarios/${apiario.id}/tratamientos`}
              className="flex min-h-12 items-center rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5"
            >
              Ver registro de tratamientos
            </Link>
            <div className="flex-1" /> {/* empuja el botón de borrar a la derecha */}
            {/* onToggle avisa al abrir o cerrar el <details>: lo guardamos para cambiar el texto */}
            <details
              className="group max-w-xl rounded-xl"
              onToggle={(e) => {
                setConfirmandoBorrado(e.currentTarget.open)
                // Al abrir, el cursor va directo a la contraseña (autoFocus no sirve: el campo ya existe cerrado)
                if (e.currentTarget.open) {
                  document.getElementById('password-borrar').focus()
                }
              }}
            >
              <summary className="flex min-h-12 w-fit cursor-pointer items-center rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95">
                {/* Con flex el navegador no pinta el triángulo: lo ponemos y gira al abrir */}
                <span aria-hidden="true" className="mr-2 text-xs transition-transform group-open:rotate-90">
                  ▶
                </span>
                {confirmandoBorrado ? 'Cerrar' : 'Eliminar apiario'}
              </summary>
              {/* Un <form> de verdad: así Enter en la contraseña envía, como en cualquier formulario */}
              <form onSubmit={borrarApiario}>
                <p className="mt-2 text-gris">
                  Se borrarán el apiario
                  {apiario.colmenas.length === 1 && ', su colmena'}
                  {apiario.colmenas.length > 1 && `, sus ${apiario.colmenas.length} colmenas`} y todo su
                  historial. No se puede deshacer.
                </p>
                <Campo
                  id="password-borrar"
                  etiqueta="Contraseña"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <p
                  role="alert"
                  className={
                    errorBorrar
                      ? 'mt-3 rounded-lg bg-[#f8e1df] px-3 py-2 text-sm font-semibold text-rojo'
                      : 'sr-only'
                  }
                >
                  {errorBorrar}
                </p>
                <button
                  type="submit"
                  disabled={borrando}
                  className="mt-4 min-h-12 rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95 disabled:opacity-60"
                >
                  {borrando ? 'Eliminando…' : 'Confirmar'}
                </button>
              </form>
            </details>
          </div>

          {mostrarFormulario && (
            <FormularioColmena
              textoBoton="Añadir colmena"
              enviar={(datos) => api.post(`/apiarios/${apiario.id}/colmenas`, datos)}
              onGuardado={anadirColmena}
              onCancelar={() => setMostrarFormulario(false)}
            />
          )}
          {avisoTratamiento && (
            <p role="status" className="mt-4 rounded-lg bg-white px-3 py-2 font-semibold shadow-sm">
              {avisoTratamiento}
            </p>
          )}

          {tratando && (
            <FormularioTratamiento
              enviar={(datos) =>
                api.post(`/apiarios/${apiario.id}/tratamientos`, { ...datos, colmenas: seleccionadas })
              }
              onCreado={tratamientoRegistrado}
              onCancelar={() => setTratando(false)}
            >
              {/* fieldset + legend: el lector de pantalla lee "Colmenas a tratar" al entrar en las casillas */}
              <fieldset className="flex flex-wrap gap-2">
                <legend className="mb-2 text-sm font-bold text-gris">Colmenas a tratar</legend>
                <label className="flex min-h-11 items-center gap-2 rounded-lg border border-borde-control px-3 font-bold">
                  <input
                    type="checkbox"
                    checked={todasMarcadas}
                    onChange={() =>
                      setSeleccionadas(todasMarcadas ? [] : tratables.map((colmena) => colmena.id))
                    }
                    className="size-5 accent-miel"
                  />
                  Todas
                </label>
                {tratables.map((colmena) => (
                  <label
                    key={colmena.id}
                    className="flex min-h-11 items-center gap-2 rounded-lg border border-borde-control px-3"
                  >
                    <input
                      type="checkbox"
                      checked={seleccionadas.includes(colmena.id)}
                      onChange={() => marcar(colmena.id)}
                      className="size-5 accent-miel"
                    />
                    {colmena.codigo}
                  </label>
                ))}
              </fieldset>
            </FormularioTratamiento>
          )}
        </>
      )}

      <h2 className="mt-8 mb-4 text-xl">Colmenas ({apiario.colmenas.length})</h2>

      {apiario.colmenas.length === 0 && <p className="text-gris">Este apiario aún no tiene colmenas.</p>}

      <hr className="my-6 border-gris/30" />

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {apiario.colmenas.map((colmena) => (
          <li key={colmena.id}>
            {/* Toda la tarjeta es un enlace a la ficha de la colmena */}
            <Link
              to={`/colmenas/${colmena.id}`}
              className="block rounded-xl bg-white p-4 shadow-sm hover:ring-2 hover:ring-miel"
            >
              <p className="text-lg font-bold">{colmena.codigo}</p>
              <p className="text-sm text-gris">
                {tiposColmena[colmena.tipo]} · {estadosColmena[colmena.estado]}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
