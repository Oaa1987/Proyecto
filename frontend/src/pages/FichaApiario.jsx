import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { mensajeDeError } from '../api/errores'
import { ArrowLeft, Crown, MapPin } from 'lucide-react'
import api from '../api/client'
import { estadosColmena, tiposColmena } from '../datos/colmenas'
import FormularioColmena from '../components/FormularioColmena'
import FormularioApiario from '../components/FormularioApiario'
import FormularioTratamiento from '../components/FormularioTratamiento'
import Campo from '../components/Campo'
import Modal from '../components/Modal'
import MenuAcciones from '../components/MenuAcciones'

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

// Cada colmena del apiario dibujada como una colmena: tejado, dos alzas, piquera y patas.
// Toda la tarjeta es un enlace a su ficha. El color de la madera cuenta su estado:
// muerta en gris, vendida a rayas verdes, enjambrada mitad madera y mitad gris
// (se fue media colonia) y huérfana con una corona tachada (sin reina)
const maderaPorEstado = {
  muerta: 'bg-[#d6dcdc]',
  vendida: 'bg-[repeating-linear-gradient(135deg,#cfe3c4_0_10px,#b3d1a2_10px_20px)]',
  enjambrada: 'bg-[linear-gradient(to_right,var(--color-miel)_50%,#d6dcdc_50%)]',
}
const tejadoPorEstado = { muerta: 'bg-gris', vendida: 'bg-verde' }

function TarjetaColmena({ colmena }) {
  const madera = maderaPorEstado[colmena.estado] ?? 'bg-miel'

  return (
    <Link to={`/colmenas/${colmena.id}`} className="group block rounded-lg">
      {/* drop-shadow sigue la silueta (tejado, caja y patas); shadow haría un rectángulo */}
      <div className="flex flex-col drop-shadow-sm transition-transform group-hover:-translate-y-1 motion-reduce:transition-none">
        {/* Tejado: sobresale por los lados, como el de verdad */}
        <div className={`-mx-2 h-4 rounded-t-md ${tejadoPorEstado[colmena.estado] ?? 'bg-[#4a5555]'}`} />
        {/* Alza de arriba, con el código */}
        <div className={`flex items-center justify-between px-4 pt-3 pb-2 ${madera}`}>
          <p className="text-lg font-bold text-pizarra">{colmena.codigo}</p>
          {/* Corona tachada: falta la reina. El texto «Huérfana» de abajo ya lo dice para el lector de pantalla */}
          {colmena.estado === 'huerfana' && (
            <span aria-hidden="true" className="relative text-pizarra/70">
              <Crown size={22} strokeWidth={2} />
              <span className="absolute top-1/2 left-1/2 h-0.5 w-7 -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-rojo" />
            </span>
          )}
        </div>
        {/* Alza de abajo, separada por la junta entre las dos cajas, con la piquera al pie */}
        <div className={`relative border-t-2 border-black/10 px-4 pt-2 pb-6 ${madera}`}>
          <p className="text-sm text-pizarra">
            {tiposColmena[colmena.tipo]} · {estadosColmena[colmena.estado]}
          </p>
          <span
            aria-hidden="true"
            className="absolute bottom-2 left-1/2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-pizarra/80"
          />
        </div>
        {/* Patas */}
        <div aria-hidden="true" className="flex justify-between px-4">
          <span className="h-3 w-2.5 bg-[#7a6648]" />
          <span className="h-3 w-2.5 bg-[#7a6648]" />
        </div>
      </div>
    </Link>
  )
}

// Ficha de un apiario con sus colmenas (RF-10)
export default function FichaApiario() {
  const { id } = useParams()
  const [apiario, setApiario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  // Qué ficha emergente está abierta: 'editar', 'colmena', 'tratar', 'eliminar' o null
  const [modal, setModal] = useState(null)
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const [errorBorrar, setErrorBorrar] = useState('')
  const [borrando, setBorrando] = useState(false)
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

  function cerrarModal() {
    setModal(null)
  }

  // El formulario la llama con la lista de colmenas recién creadas: las añadimos sin volver a pedir el apiario
  function anadirColmenas(nuevas) {
    // Objeto y array nuevos: si solo hiciéramos push, React no vería el cambio y no repintaría
    setApiario({ ...apiario, colmenas: [...apiario.colmenas, ...nuevas] })
    cerrarModal()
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
    cerrarModal()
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
    return (
      <p role="status" className="text-gris">
        Cargando…
      </p>
    )
  }

  if (error) {
    return (
      <>
        <VolverAApiarios />
        <p role="alert" className="font-semibold text-rojo">
          {error}
        </p>
      </>
    )
  }
  // Una colmena muerta o vendida no se trata
  const tratables = apiario.colmenas.filter((colmena) => !['muerta', 'vendida'].includes(colmena.estado))
  const todasMarcadas = tratables.length > 0 && seleccionadas.length === tratables.length

  const acciones = [
    { texto: 'Añadir colmenas', onClick: () => setModal('colmena') },
    // Sin colmenas vivas no hay nada que tratar
    ...(tratables.length > 0
      ? [
          {
            texto: 'Tratar varias colmenas',
            onClick: () => {
              setSeleccionadas([])
              setAvisoTratamiento('')
              setModal('tratar')
            },
          },
        ]
      : []),
    { texto: 'Ver registro de tratamientos', to: `/apiarios/${apiario.id}/tratamientos` },
    {
      texto: 'Eliminar apiario',
      peligro: true,
      onClick: () => {
        setPassword('')
        setErrorBorrar('')
        setModal('eliminar')
      },
    },
  ]

  return (
    <>
      <VolverAApiarios />

      {/* Título a la izquierda y acciones a la derecha; en el móvil, si no caben, las acciones bajan */}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-[28px]">{apiario.nombre}</h1>
          {apiario.ubicacion && (
            <p className="flex items-center gap-1.5 text-gris">
              <MapPin size={18} aria-hidden="true" className="shrink-0" />
              {apiario.ubicacion}
            </p>
          )}
          {apiario.descripcion && <p className="mt-2">{apiario.descripcion}</p>}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setModal('editar')}
            className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
          >
            Editar apiario
          </button>
          <MenuAcciones etiqueta="Más acciones del apiario" acciones={acciones} />
        </div>
      </div>

      {avisoTratamiento && (
        <p role="status" className="mt-4 rounded-lg bg-white px-3 py-2 font-semibold shadow-sm">
          {avisoTratamiento}
        </p>
      )}

      {modal === 'editar' && (
        <Modal titulo="Editar apiario" onCerrar={cerrarModal}>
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
              cerrarModal()
            }}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal === 'colmena' && (
        <Modal titulo="Añadir colmenas" onCerrar={cerrarModal}>
          <FormularioColmena
            textoBoton="Añadir colmenas"
            enviar={(datos) => api.post(`/apiarios/${apiario.id}/colmenas`, datos)}
            onGuardado={anadirColmenas}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal === 'tratar' && (
        <Modal titulo="Tratar varias colmenas" onCerrar={cerrarModal}>
          <FormularioTratamiento
            enviar={(datos) =>
              api.post(`/apiarios/${apiario.id}/tratamientos`, { ...datos, colmenas: seleccionadas })
            }
            onCreado={tratamientoRegistrado}
            onCancelar={cerrarModal}
          >
            {/* fieldset + legend: el lector de pantalla lee "Colmenas a tratar" al entrar en las casillas */}
            <fieldset className="flex flex-wrap gap-2">
              <legend className="mb-2 text-sm font-bold text-gris">Colmenas a tratar</legend>
              <label className="flex min-h-11 items-center gap-2 rounded-lg border border-borde-control bg-white px-3 font-bold">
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
                  className="flex min-h-11 items-center gap-2 rounded-lg border border-borde-control bg-white px-3"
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
        </Modal>
      )}

      {modal === 'eliminar' && (
        <Modal titulo="Eliminar apiario" onCerrar={cerrarModal}>
          {/* Un <form> de verdad: así Enter en la contraseña envía, como en cualquier formulario */}
          <form onSubmit={borrarApiario}>
            <p className="mb-4 text-gris">
              Se borrarán el apiario
              {apiario.colmenas.length === 1 && ', su colmena'}
              {apiario.colmenas.length > 1 && `, sus ${apiario.colmenas.length} colmenas`} y todo su
              historial. No se puede deshacer.
            </p>
            <Campo
              id="password-borrar"
              etiqueta="Contraseña"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <p
              role="alert"
              className={
                errorBorrar
                  ? 'mt-3 rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo'
                  : 'sr-only'
              }
            >
              {errorBorrar}
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              {/* Mismo orden que al borrar una colmena: Cancelar primero */}
              <button
                type="button"
                onClick={cerrarModal}
                className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={borrando}
                className="min-h-12 rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95 disabled:opacity-60"
              >
                {borrando ? 'Eliminando…' : 'Eliminar apiario'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      <h2 className="mt-8 mb-4 text-xl">Colmenas Totales ({apiario.colmenas.length})</h2>

      {apiario.colmenas.length === 0 && <p className="text-gris">Este apiario aún no tiene colmenas.</p>}

      <hr className="my-6 border-gris/30" />

      <ul className="mt-6 grid gap-x-8 gap-y-6 px-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {apiario.colmenas.map((colmena) => (
          <li key={colmena.id}>
            {/* Toda la tarjeta es un enlace a la ficha de la colmena */}
            <TarjetaColmena colmena={colmena} />
          </li>
        ))}
      </ul>
    </>
  )
}
