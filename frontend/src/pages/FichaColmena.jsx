import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import api from '../api/client'
import { estadosColmena, tiposColmena } from '../datos/colmenas'
import { mensajeDeError } from '../api/errores'
import { estadosGenerales, formatearFecha, hoy, nivelesVarroa, temperamentos } from '../datos/revisiones'
import { motivosTratamiento } from '../datos/tratamientos'
import { coloresMarca, origenesReina } from '../datos/reinas'
import FormularioReina from '../components/FormularioReina'
import FormularioRevision from '../components/FormularioRevision'
import FormularioTratamiento from '../components/FormularioTratamiento'
import { tiposAlimentacion, unidadesAlimentacion } from '../datos/alimentaciones'
import FormularioAlimentacion from '../components/FormularioAlimentacion'
import FormularioColmena from '../components/FormularioColmena'
import Campo from '../components/Campo'
import Desplegable from '../components/Desplegable'

const tiposHistorial = {
  todo: 'Todo',
  revision: 'Revisiones',
  tratamiento: 'Tratamientos',
  alimentacion: 'Alimentación',
  reina: 'Reinas',
}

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
      <p className="text-xs font-bold tracking-wide text-gris uppercase">Revisión</p>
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

// Pone fecha de fin a un tratamiento en curso (RF-22). Por defecto hoy, pero se puede elegir otro día
function FinalizarTratamiento({ tratamiento, onFinalizado }) {
  const [fechaFin, setFechaFin] = useState(hoy())
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function finalizar(e) {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      const { data } = await api.patch(`/tratamientos/${tratamiento.id}/finalizar`, { fecha_fin: fechaFin })
      onFinalizado(data)
    } catch (err) {
      // 422: fecha no válida (viene en errors) o ya finalizado (solo en message)
      setError(
        err.response?.status === 422
          ? (err.response.data.errors?.fecha_fin?.[0] ?? err.response.data.message)
          : mensajeDeError(err),
      )
    } finally {
      setCargando(false)
    }
  }

  return (
    <form onSubmit={finalizar} className="mt-3 flex flex-wrap items-end gap-3">
      <div>
        {/* id con el del tratamiento: puede haber varios en curso en la misma ficha */}
        <label htmlFor={`fecha-fin-${tratamiento.id}`} className="block text-sm font-bold text-gris">
          Fecha de fin
        </label>
        <input
          id={`fecha-fin-${tratamiento.id}`}
          type="date"
          required
          min={tratamiento.fecha_inicio}
          max={hoy()}
          value={fechaFin}
          onChange={(e) => setFechaFin(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `fecha-fin-${tratamiento.id}-error` : undefined}
          className="mt-1 block min-h-12 rounded-lg border border-borde-control bg-white px-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-miel aria-[invalid=true]:border-rojo"
        />
      </div>
      <button
        type="submit"
        disabled={cargando}
        className="min-h-12 rounded-lg border-2 border-pizarra px-4 font-bold text-pizarra hover:bg-crema disabled:opacity-60"
      >
        {cargando ? 'Guardando…' : 'Finalizar'}
      </button>
      {error && (
        <p
          id={`fecha-fin-${tratamiento.id}-error`}
          role="alert"
          className="w-full text-sm font-semibold text-rojo"
        >
          {error}
        </p>
      )}
    </form>
  )
}

// Un tratamiento está "en curso" (RF-21) si no tiene fin o si su fin previsto aún no ha llegado.
// Las fechas "2026-11-05" se comparan bien como texto
function TarjetaTratamiento({ tratamiento, onFinalizado }) {
  const { fecha_inicio, fecha_fin } = tratamiento
  const enCurso = !fecha_fin || fecha_fin > hoy()

  // Cada texto se calcula solo en su caso: formatearFecha(null) rompería la página
  let periodo = `En curso desde el ${formatearFecha(fecha_inicio)}`
  if (fecha_fin && enCurso) periodo += `, fin previsto el ${formatearFecha(fecha_fin)}`
  else if (fecha_fin) periodo = `Del ${formatearFecha(fecha_inicio)} al ${formatearFecha(fecha_fin)}`

  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="text-xs font-bold tracking-wide text-gris uppercase">Tratamiento</p>
      <p className="font-bold">
        {tratamiento.producto} · {motivosTratamiento[tratamiento.motivo]}
      </p>
      <p className="text-sm text-gris">{periodo}</p>

      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {tratamiento.materia_activa && <li>Materia activa: {tratamiento.materia_activa}</li>}
        {tratamiento.dosis && <li>Dosis: {tratamiento.dosis}</li>}
      </ul>

      {tratamiento.observaciones && <p className="mt-2 whitespace-pre-line">{tratamiento.observaciones}</p>}

      {enCurso && <FinalizarTratamiento tratamiento={tratamiento} onFinalizado={onFinalizado} />}
    </li>
  )
}

// Una alimentación del historial; la cantidad llega como "2.50" y se muestra como "2,5"
function TarjetaAlimentacion({ alimentacion }) {
  const { fecha, tipo, cantidad, unidad, observaciones } = alimentacion
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="text-xs font-bold tracking-wide text-gris uppercase">Alimentación</p>
      <p className="font-bold">{formatearFecha(fecha)}</p>
      <p className="text-sm text-gris">{tiposAlimentacion[tipo]}</p>
      <p className="text-sm text-gris">
        {Number(cantidad).toLocaleString('es-ES')} {unidadesAlimentacion[unidad]}
      </p>
      {observaciones && <p className="mt-2 whitespace-pre-line">{observaciones}</p>}
    </li>
  )
}

// Una reina: la activa arriba de la ficha y todas en el historial (RF-17 y RF-18)
function TarjetaReina({ reina }) {
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="text-xs font-bold tracking-wide text-gris uppercase">Reina</p>
      <p className="font-bold">
        {reina.anio_nacimiento ? `Nacida en ${reina.anio_nacimiento}` : 'Año de nacimiento desconocido'}
      </p>
      <p className="text-sm text-gris">
        {reina.marcada ? `Marcada en ${coloresMarca[reina.color_marca]?.toLowerCase()}` : 'Sin marcar'} ·
        Origen: {origenesReina[reina.origen].toLowerCase()}
      </p>
      {reina.fecha_retirada && (
        <p className="text-sm text-gris">Sustituida el {formatearFecha(reina.fecha_retirada)}</p>
      )}
    </li>
  )
}

// Ficha de una colmena con su historial de revisiones, tratamientos y alimentaciones (FU-08, FU-09 y FU-10)
export default function FichaColmena() {
  const { id } = useParams()
  const [colmena, setColmena] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [editando, setEditando] = useState(false)
  const navigate = useNavigate()
  const [errorBorrar, setErrorBorrar] = useState('')
  const [borrando, setBorrando] = useState(false)
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false)
  const [mostrarFormTratamiento, setMostrarFormTratamiento] = useState(false)
  const [filtroTipo, setFiltroTipo] = useState('todo')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [mostrarFormAlimentacion, setMostrarFormAlimentacion] = useState(false)
  const [mostrarFormReina, setMostrarFormReina] = useState(false)

  useEffect(() => {
    api
      .get(`/colmenas/${id}`)
      .then(({ data }) => {
        setColmena(data)
        document.title = `Colmena ${data.codigo} · Nectara`
      })
      .catch((err) => {
        // El backend responde 404 si no existe o si es de otro usuario
        setError(err.response?.status === 404 ? 'Esta colmena no existe.' : 'No se pudo cargar la colmena.')
      })
      .finally(() => setCargando(false))
  }, [id])

  async function borrarColmena(e) {
    e.preventDefault()
    setErrorBorrar('')
    setBorrando(true)
    try {
      await api.delete(`/colmenas/${colmena.id}`)
      navigate(`/apiarios/${colmena.apiario.id}`) // volvemos a la ficha de su apiario
    } catch (err) {
      setErrorBorrar(mensajeDeError(err))
      setBorrando(false)
    }
  }

  // El formulario la llama con la revisión recién guardada: la añadimos sin volver a pedir la colmena.
  // Va al principio porque el historial está ordenado de la más reciente a la más antigua
  function anadirRevision(revision) {
    setColmena({ ...colmena, revisiones: [revision, ...colmena.revisiones] })
    setMostrarFormulario(false) // cerramos el formulario al guardar
  }

  // Aquí sí reordenamos por fecha de inicio: se suele anotar un tratamiento días después de empezarlo.
  // "2026-11-03" se ordena bien como texto; localeCompare al revés = de la más reciente a la más antigua
  function anadirTratamiento(tratamiento) {
    const tratamientos = [tratamiento, ...colmena.tratamientos].sort((a, b) =>
      b.fecha_inicio.localeCompare(a.fecha_inicio),
    )
    setColmena({ ...colmena, tratamientos })
    setMostrarFormTratamiento(false) // cerramos el formulario al guardar
  }

  // Sustituye en la lista el tratamiento que se acaba de finalizar; el orden no cambia
  function actualizarTratamiento(tratamiento) {
    setColmena({
      ...colmena,
      tratamientos: colmena.tratamientos.map((t) => (t.id === tratamiento.id ? tratamiento : t)),
    })
  }

  function anadirAlimentacion(alimentacion) {
    const alimentaciones = [alimentacion, ...colmena.alimentaciones].sort((a, b) =>
      b.fecha.localeCompare(a.fecha),
    )
    setColmena({ ...colmena, alimentaciones })
    setMostrarFormAlimentacion(false) // cerramos el formulario al guardar
  }

  // La nueva queda activa y la anterior pasa al historial, igual que hace el backend en su transacción
  function anadirReina(reina) {
    const anteriores = colmena.reinas.map((r) =>
      r.activa ? { ...r, activa: false, fecha_retirada: hoy() } : r,
    )
    setColmena({ ...colmena, reinas: [reina, ...anteriores] })
    setMostrarFormReina(false)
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
  // RF-27: las tres listas en una sola línea de tiempo, de la más reciente a la más antigua.
  // Cada entrada guarda su tipo (para elegir la tarjeta) y la fecha por la que se ordena
  const historial = [
    ...colmena.revisiones.map((dato) => ({ tipo: 'revision', fecha: dato.fecha, dato })),
    ...colmena.tratamientos.map((dato) => ({ tipo: 'tratamiento', fecha: dato.fecha_inicio, dato })),
    ...colmena.alimentaciones.map((dato) => ({ tipo: 'alimentacion', fecha: dato.fecha, dato })),
    ...colmena.reinas.map((dato) => ({ tipo: 'reina', fecha: dato.created_at, dato })),
  ]
    .filter((entrada) => filtroTipo === 'todo' || entrada.tipo === filtroTipo)
    // Las fechas "2026-11-05" se comparan bien como texto, igual que en TarjetaTratamiento
    .filter((entrada) => (!desde || entrada.fecha >= desde) && (!hasta || entrada.fecha <= hasta))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))

  return (
    <>
      <Volver apiario={colmena.apiario} />

      {editando ? (
        <>
          <h1 className="mb-4 text-[28px]">Editar colmena</h1>
          <FormularioColmena
            inicial={{
              codigo: colmena.codigo,
              tipo: colmena.tipo,
              estado: colmena.estado,
              fecha_alta: colmena.fecha_alta ?? '',
              notas: colmena.notas ?? '',
            }}
            textoBoton="Guardar cambios"
            enviar={(datos) => api.put(`/colmenas/${colmena.id}`, datos)}
            onGuardado={(actualizada) => {
              setColmena({ ...colmena, ...actualizada })
              setEditando(false)
            }}
            onCancelar={() => setEditando(false)}
          />
        </>
      ) : (
        <>
          <h1 className="text-[28px]">Colmena {colmena.codigo}</h1>
          <p className="text-gris">
            {tiposColmena[colmena.tipo]} · {estadosColmena[colmena.estado]}
          </p>
          {colmena.notas && <p className="mt-2 whitespace-pre-line">{colmena.notas}</p>}
          <div className="mt-4 flex flex-wrap items-start gap-3">
            <button
              type="button"
              onClick={() => setEditando(true)}
              className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
            >
              Editar colmena
            </button>
            <div className="flex-1" />
            <details
              className="max-w-xl rounded-xl"
              onToggle={(e) => setConfirmandoBorrado(e.currentTarget.open)}
            >
              <summary className="flex min-h-12 cursor-pointer items-center rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95">
                {confirmandoBorrado ? 'Cerrar' : 'Eliminar colmena'}
              </summary>
              <form onSubmit={borrarColmena}>
                <p className="mt-2 text-gris">
                  Se borrarán la colmena y todo su historial. No se puede deshacer. Si quieres conservarlo,
                  cambia su estado a "Muerta" o "Vendida".
                </p>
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
        </>
      )}
      {/* Reina activa (RF-17). Las anteriores (RF-18) están en el historial, filtrando por "Reinas" */}
      <section className="mt-8">
        <h2 className="mb-4 text-xl">Reina</h2>
        {colmena.reinas.find((reina) => reina.activa) ? (
          <ul className="mb-4 max-w-xl">
            <TarjetaReina reina={colmena.reinas.find((reina) => reina.activa)} />
          </ul>
        ) : (
          <p className="mb-4 text-gris">No hay ninguna reina registrada.</p>
        )}

        {!['muerta', 'vendida'].includes(colmena.estado) && (
          <button
            type="button"
            onClick={() => setMostrarFormReina(!mostrarFormReina)}
            aria-expanded={mostrarFormReina}
            className="mb-4 min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
          >
            {mostrarFormReina ? 'Cerrar sin guardar' : 'Registrar o sustituir reina'}
          </button>
        )}

        {mostrarFormReina && <FormularioReina colmenaId={colmena.id} onCreada={anadirReina} />}
      </section>

      {/* Móvil: una sección debajo de otra; desde 1024 px, dos columnas; desde 1280 px, las tres en fila */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-2 xl:grid-cols-3">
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
        </section>

        <section>
          <h2 className="mb-4 text-xl">Tratamientos ({colmena.tratamientos.length})</h2>
          {['muerta', 'vendida'].includes(colmena.estado) ? (
            <p className="mb-4 text-gris">Una colmena muerta o vendida no se puede tratar.</p>
          ) : (
            <button
              type="button"
              onClick={() => setMostrarFormTratamiento(!mostrarFormTratamiento)}
              aria-expanded={mostrarFormTratamiento}
              className="mb-4 min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
            >
              {mostrarFormTratamiento ? 'Cerrar sin guardar' : 'Nuevo tratamiento'}
            </button>
          )}

          {mostrarFormTratamiento && (
            <FormularioTratamiento
              enviar={(datos) => api.post(`/colmenas/${colmena.id}/tratamientos`, datos)}
              onCreado={anadirTratamiento}
            />
          )}
        </section>

        <section>
          <h2 className="mb-4 text-xl">Alimentación ({colmena.alimentaciones.length})</h2>

          {['muerta', 'vendida'].includes(colmena.estado) ? (
            <p className="mb-4 text-gris">Una colmena muerta o vendida no se puede alimentar.</p>
          ) : (
            <button
              type="button"
              onClick={() => setMostrarFormAlimentacion(!mostrarFormAlimentacion)}
              aria-expanded={mostrarFormAlimentacion}
              className="mb-4 min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
            >
              {mostrarFormAlimentacion ? 'Cerrar sin guardar' : 'Nueva alimentación'}
            </button>
          )}

          {mostrarFormAlimentacion && (
            <FormularioAlimentacion colmenaId={colmena.id} onCreada={anadirAlimentacion} />
          )}
        </section>
      </div>
      <section className="mt-10">
        <h2 className="mb-4 text-xl">Historial</h2>

        {/* Filtros (RF-27): por tipo y por fechas. Un filtro vacío no filtra */}
        <div className="mb-4 grid max-w-3xl gap-4 sm:grid-cols-3">
          <Desplegable
            id="filtro-tipo"
            etiqueta="Mostrar"
            opciones={tiposHistorial}
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
          />
          <Campo
            id="desde"
            etiqueta="Desde"
            type="date"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
          />
          <Campo
            id="hasta"
            etiqueta="Hasta"
            type="date"
            value={hasta}
            onChange={(e) => setHasta(e.target.value)}
          />
        </div>

        {historial.length === 0 ? (
          <p className="text-gris">
            {filtroTipo === 'todo' && !desde && !hasta
              ? 'Esta colmena aún no tiene nada registrado.'
              : 'No hay nada que mostrar con estos filtros.'}
          </p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {historial.map(({ tipo, dato }) => {
              // La key junta tipo e id: una revisión y un tratamiento pueden tener el mismo id
              const key = `${tipo}-${dato.id}`
              if (tipo === 'revision') return <TarjetaRevision key={key} revision={dato} />
              if (tipo === 'reina') return <TarjetaReina key={key} reina={dato} />
              if (tipo === 'tratamiento')
                return (
                  <TarjetaTratamiento key={key} tratamiento={dato} onFinalizado={actualizarTratamiento} />
                )
              return <TarjetaAlimentacion key={key} alimentacion={dato} />
            })}
          </ul>
        )}
      </section>
    </>
  )
}
