import { useState, type SubmitEvent } from 'react'
import { isAxiosError } from 'axios'
import api from '../api/client'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import { datosIniciales, hoy } from '../datos/revisiones'
import { colorDelAnio, coloresMarca, origenesReina } from '../datos/reinas'
import Campo, { type EventoCampo } from './Campo'
import Desplegable from './Desplegable'
import type { Reina } from '../tipos'

function formularioVacio(): {
  anio_nacimiento: string
  marcada: boolean
  color_marca: string
  origen: string
} {
  return { anio_nacimiento: hoy().slice(0, 4), marcada: false, color_marca: '', origen: 'propia' }
}

// Registrar o sustituir la reina de una colmena (RF-17)
// Con inicial, corrige los datos de una reina ya guardada (no sustituye a nadie)
export default function FormularioReina({
  colmenaId,
  inicial,
  onCreada,
  onCancelar,
}: {
  colmenaId?: number
  inicial?: Reina
  onCreada: (reina: Reina) => void
  onCancelar?: () => void
}) {
  const [datos, setDatos] = useState(() => datosIniciales(formularioVacio(), inicial))
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [cargando, setCargando] = useState(false)

  function cambiar(e: EventoCampo) {
    const { name, value, type } = e.target
    // Una casilla no tiene value útil: lo que cuenta es si está marcada (checked)
    const nuevos = { ...datos, [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value }
    // Al marcarla o al cambiar el año, se propone el color del código internacional
    if (nuevos.marcada && nuevos.anio_nacimiento && (name === 'marcada' || name === 'anio_nacimiento')) {
      nuevos.color_marca = colorDelAnio(Number(nuevos.anio_nacimiento))
    }
    if (!nuevos.marcada) nuevos.color_marca = ''
    setDatos(nuevos)
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorGeneral('')
    setErrores({})
    setCargando(true)

    try {
      const { data } = inicial
        ? await api.put<Reina>(`/reinas/${inicial.id}`, datos)
        : await api.post<Reina>(`/colmenas/${colmenaId}/reinas`, datos)
      onCreada(data)
      if (!inicial) setDatos(formularioVacio())
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 422) {
        setErrores(erroresPorCampo(err))
        setErrorGeneral('Revisa los campos marcados.')
      } else {
        setErrorGeneral(mensajeDeError(err))
      }
    } finally {
      setCargando(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 flex max-w-xl flex-col gap-4 rounded-xl bg-white p-4 shadow-sm"
    >
      <h3 className="text-lg font-bold">{inicial ? 'Corregir reina' : 'Nueva reina'}</h3>
      {!inicial && (
        <p className="text-sm text-gris">Si la colmena ya tiene reina, la actual pasará al historial.</p>
      )}

      <Campo
        id="anio_nacimiento"
        name="anio_nacimiento"
        etiqueta="Año de nacimiento"
        type="number"
        min="2000"
        max={hoy().slice(0, 4)}
        inputMode="numeric"
        value={datos.anio_nacimiento}
        onChange={cambiar}
        error={errores.anio_nacimiento}
      />

      {/* El <label> envuelve la casilla: se puede pulsar todo el texto, también con guantes */}
      <label className="flex min-h-11 items-center gap-3 font-bold">
        <input
          type="checkbox"
          name="marcada"
          checked={datos.marcada}
          onChange={cambiar}
          className="size-5 accent-miel"
        />
        Está marcada
      </label>

      {datos.marcada && (
        <Desplegable
          id="color_marca"
          etiqueta="Color de la marca"
          opciones={coloresMarca}
          opcional
          value={datos.color_marca}
          onChange={cambiar}
          error={errores.color_marca}
        />
      )}

      <Desplegable
        id="origen"
        etiqueta="Origen"
        opciones={origenesReina}
        value={datos.origen}
        onChange={cambiar}
        error={errores.origen}
      />

      <p
        role="alert"
        className={
          errorGeneral ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'
        }
      >
        {errorGeneral}
      </p>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={cargando}
          className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {cargando ? 'Guardando…' : 'Guardar reina'}
        </button>

        {onCancelar && (
          <button
            type="button"
            onClick={onCancelar}
            className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5 md:min-h-[52px]"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  )
}
