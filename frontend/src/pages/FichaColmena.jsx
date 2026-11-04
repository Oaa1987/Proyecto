import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import api from '../api/client'
import { estadosColmena, tiposColmena } from '../datos/colmenas'
import { estadosGenerales, formatearFecha, nivelesVarroa, temperamentos } from '../datos/revisiones'
import { motivosTratamiento } from '../datos/tratamientos'
import FormularioRevision from '../components/FormularioRevision'
import FormularioTratamiento from '../components/FormularioTratamiento'

// Enlace de vuelta: al apiario de la colmena si ya lo conocemos, si no al listado
function Volver({ apiario }) {
  return (
    <Link
      to={apiario ? `/apiarios/${apiario.id}` : '/apiarios'}
      className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-gris hover:text-pizarra"
    >
      <ArrowLeft size={20} aria-hidden="true" />
      {apiario ? apiario.nombre : 'Mis apiarios'}
    </Link>
  )
}

// Una revisión del historial. Solo muestra los datos que se anotaron
function TarjetaRevision({ revision }) {
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold">{formatearFecha(revision.fecha)}</p>
      <p className="text-sm text-gris">Estado general: {estadosGenerales[revision.estado_general]}</p>

      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <li>Reina: {revision.reina_vista ? 'vista' : 'no vista'}</li>
        <li>Puesta: {revision.hay_puesta ? 'sí' : 'no'}</li>
        {/* != null: el 0 sí se muestra (0 cuadros), solo se oculta si no se midió */}
        {revision.cuadros_cria != null && <li>Cuadros de cría: {revision.cuadros_cria}</li>}
        {revision.cuadros_miel != null && <li>Cuadros de miel: {revision.cuadros_miel}</li>}
        {revision.nivel_varroa && <li>Varroa: {nivelesVarroa[revision.nivel_varroa]}</li>}
        {revision.temperamento && <li>Temperamento: {temperamentos[revision.temperamento]}</li>}
      </ul>

      {revision.observaciones && <p className="mt-2 whitespace-pre-line">{revision.observaciones}</p>}
    </li>
  )
}

// Un tratamiento: sin fecha de fin está "en curso" (RF-21)
function TarjetaTratamiento({ tratamiento }) {
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold">
        {tratamiento.producto} · {motivosTratamiento[tratamiento.motivo]}
      </p>
      <p className="text-sm text-gris">
        {tratamiento.fecha_fin
          ? `Del ${formatearFecha(tratamiento.fecha_inicio)} al ${formatearFecha(tratamiento.fecha_fin)}`
          : `En curso desde el ${formatearFecha(tratamiento.fecha_inicio)}`}
      </p>

      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {tratamiento.materia_activa && <li>Materia activa: {tratamiento.materia_activa}</li>}
        {tratamiento.dosis && <li>Dosis: {tratamiento.dosis}</li>}
      </ul>

      {tratamiento.observaciones && <p className="mt-2 whitespace-pre-line">{tratamiento.observaciones}</p>}
    </li>
  )
}

// Ficha de una colmena con su historial de revisiones y tratamientos (FU-08, FU-09 y FU-10)
export default function FichaColmena() {
  const { id } = useParams()
  const [colmena, setColmena] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [mostrarFormTratamiento, setMostrarFormTratamiento] = useState(false)

  useEffect(() => {
    api
      .get(`/colmenas/${id}`)
      .then(({ data }) => {
        setColmena(data)
        document.title = `Colmena ${data.codigo} · Nectara`
      })
      .catch((err) => {
        // El backend responde 404 si no existe o si es de otro usuario
        setError(
          err.response?.status === 404 ? 'Esta colmena no existe.' : 'No se pudo cargar la colmena.',
        )
      })
      .finally(() => setCargando(false))
  }, [id])

  // El formulario la llama con la revisión recién guardada: la añadimos sin volver a pedir la colmena.
  // Va al principio porque el historial está ordenado de la más reciente a la más antigua
  function anadirRevision(revision) {
    setColmena({ ...colmena, revisiones: [revision, ...colmena.revisiones] })
  }

  // Aquí sí reordenamos por fecha de inicio: se suele anotar un tratamiento días después de empezarlo.
  // "2026-11-03" se ordena bien como texto; localeCompare al revés = de la más reciente a la más antigua
  function anadirTratamiento(tratamiento) {
    const tratamientos = [tratamiento, ...colmena.tratamientos].sort((a, b) =>
      b.fecha_inicio.localeCompare(a.fecha_inicio),
    )
    setColmena({ ...colmena, tratamientos })
  }

  if (cargando) {
    return <p className="text-gris">Cargando...</p>
  }

  if (error) {
    return (
      <>
        <Volver />
        <p className="text-rojo">{error}</p>
      </>
    )
  }

  return (
    <>
      <Volver apiario={colmena.apiario} />

      <h1 className="text-[28px]">Colmena {colmena.codigo}</h1>
      <p className="text-gris">
        {tiposColmena[colmena.tipo]} · {estadosColmena[colmena.estado]}
      </p>
      {colmena.notas && <p className="mt-2 whitespace-pre-line">{colmena.notas}</p>}

      {/* Desde 1024 px, revisiones y tratamientos lado a lado; en móvil, una debajo de otra */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-xl">Revisiones ({colmena.revisiones.length})</h2>

          {/* El formulario queda oculto hasta que se pide, para que el historial se vea entero */}
          <button
            type="button"
            onClick={() => setMostrarFormulario(!mostrarFormulario)}
            aria-expanded={mostrarFormulario}
            className="mb-4 min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
          >
            {mostrarFormulario ? 'Cerrar sin guardar' : 'Nueva revisión'}
          </button>

          {mostrarFormulario && <FormularioRevision colmenaId={colmena.id} onCreada={anadirRevision} />}

          {colmena.revisiones.length === 0 ? (
            <p className="text-gris">Esta colmena aún no tiene revisiones.</p>
          ) : (
            <ul className="grid gap-3">
              {colmena.revisiones.map((revision) => (
                <TarjetaRevision key={revision.id} revision={revision} />
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-xl">Tratamientos ({colmena.tratamientos.length})</h2>

          <button
            type="button"
            onClick={() => setMostrarFormTratamiento(!mostrarFormTratamiento)}
            aria-expanded={mostrarFormTratamiento}
            className="mb-4 min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
          >
            {mostrarFormTratamiento ? 'Cerrar sin guardar' : 'Nuevo tratamiento'}
          </button>

          {mostrarFormTratamiento && (
            <FormularioTratamiento colmenaId={colmena.id} onCreado={anadirTratamiento} />
          )}

          {colmena.tratamientos.length === 0 ? (
            <p className="text-gris">Esta colmena aún no tiene tratamientos.</p>
          ) : (
            <ul className="grid gap-3">
              {colmena.tratamientos.map((tratamiento) => (
                <TarjetaTratamiento key={tratamiento.id} tratamiento={tratamiento} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
