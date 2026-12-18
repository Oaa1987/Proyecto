import { useState } from 'react'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import { estadosGenerales, formatearFecha, hoy, nivelesVarroa, temperamentos } from '../datos/revisiones'
import { motivosTratamiento } from '../datos/tratamientos'
import { coloresMarca, origenesReina } from '../datos/reinas'
import { tiposAlimentacion, unidadesAlimentacion } from '../datos/alimentaciones'

// Las tarjetas de cada tipo de registro en el historial de una colmena (HistorialColmena)

// Marca lo anotado sin conexión que aún no está en el servidor, o que el servidor ha rechazado
function AvisoPendiente({ registro }) {
  if (!registro.pendiente) return null
  return (
    <p className={`text-sm font-bold ${registro.error ? 'text-rojo' : 'text-gris'}`}>
      {registro.error ? `No se pudo enviar: ${registro.error}` : 'Pendiente de enviar'}
    </p>
  )
}

// Una revisión del historial. Solo muestra los datos que se anotaron
export function TarjetaRevision({ revision }) {
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold">{formatearFecha(revision.fecha)}</p>
      <AvisoPendiente registro={revision} />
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
          className="mt-1 block min-h-12 rounded-lg border border-borde-control bg-white px-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra aria-[invalid=true]:border-rojo"
        />
      </div>
      <button
        type="submit"
        disabled={cargando}
        className="min-h-12 rounded-lg border-2 border-pizarra px-4 font-bold text-pizarra hover:bg-pizarra/5 disabled:opacity-60"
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
export function TarjetaTratamiento({ tratamiento, onFinalizado }) {
  const { fecha_inicio, fecha_fin } = tratamiento
  const enCurso = !fecha_fin || fecha_fin > hoy()

  // Cada texto se calcula solo en su caso: formatearFecha(null) rompería la página
  let periodo = `En curso desde el ${formatearFecha(fecha_inicio)}`
  if (fecha_fin && enCurso) periodo += `, fin previsto el ${formatearFecha(fecha_fin)}`
  else if (fecha_fin) periodo = `Del ${formatearFecha(fecha_inicio)} al ${formatearFecha(fecha_fin)}`

  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold">
        {tratamiento.producto} · {motivosTratamiento[tratamiento.motivo]}
      </p>
      <AvisoPendiente registro={tratamiento} />
      <p className="text-sm text-gris">{periodo}</p>

      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {tratamiento.materia_activa && <li>Materia activa: {tratamiento.materia_activa}</li>}
        {tratamiento.dosis && <li>Dosis: {tratamiento.dosis}</li>}
      </ul>

      {tratamiento.observaciones && <p className="mt-2 whitespace-pre-line">{tratamiento.observaciones}</p>}

      {/* Mientras está pendiente no existe en el servidor: no hay nada que finalizar */}
      {enCurso && !tratamiento.pendiente && (
        <FinalizarTratamiento tratamiento={tratamiento} onFinalizado={onFinalizado} />
      )}
    </li>
  )
}

// Una alimentación del historial; la cantidad llega como "2.50" y se muestra como "2,5"
export function TarjetaAlimentacion({ alimentacion }) {
  const { fecha, tipo, cantidad, unidad, observaciones } = alimentacion
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold">{formatearFecha(fecha)}</p>
      <AvisoPendiente registro={alimentacion} />
      <p className="text-sm text-gris">{tiposAlimentacion[tipo]}</p>
      <p className="text-sm text-gris">
        {Number(cantidad).toLocaleString('es-ES')} {unidadesAlimentacion[unidad]}
      </p>
      {observaciones && <p className="mt-2 whitespace-pre-line">{observaciones}</p>}
    </li>
  )
}

// Una reina en el historial (RF-17 y RF-18)
export function TarjetaReina({ reina }) {
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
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
