import { useState, type SubmitEvent, type ReactNode } from 'react'
import { isAxiosError } from 'axios'
import api from '../api/client'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import { datosIniciales, hoy } from '../datos/revisiones'
import { tiposAlimentacion, unidadesAlimentacion } from '../datos/alimentaciones'
import Campo, { type EventoCampo } from './Campo'
import Desplegable from './Desplegable'
import type { Alimentacion } from '../tipos'

function formularioVacio() {
  return {
    fecha: hoy(),
    tipo: 'jarabe_1_1', // el primero de la lista: es lo que muestra el desplegable
    cantidad: '',
    unidad: 'kg',
    observaciones: '',
  }
}

// Alta de una alimentación desde la ficha de su colmena (FU-09, RF-23)
// Con inicial, corrige una alimentación ya guardada.
// Con enviar y children, la ficha del apiario alimenta varias colmenas (children = las casillas).
// R: lo que devuelve la API, una alimentación o, con enviar, las de todas las colmenas
export default function FormularioAlimentacion<R = Alimentacion>({
  colmenaId,
  inicial,
  onCreada,
  onCancelar,
  enviar,
  children,
}: {
  colmenaId?: number
  inicial?: Alimentacion
  onCreada: (data: R) => void
  onCancelar?: () => void
  enviar?: (datos: ReturnType<typeof formularioVacio>) => Promise<{ data: R }>
  children?: ReactNode
}) {
  const [datos, setDatos] = useState(() => datosIniciales(formularioVacio(), inicial))
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [cargando, setCargando] = useState(false)

  function cambiar(e: EventoCampo) {
    setDatos({ ...datos, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorGeneral('')
    setErrores({})
    setCargando(true)

    try {
      const { data } = inicial
        ? await api.put(`/alimentaciones/${inicial.id}`, datos)
        : enviar
          ? await enviar(datos)
          : await api.post(`/colmenas/${colmenaId}/alimentaciones`, datos)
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
      <h3 className="text-lg font-bold">{inicial ? 'Corregir alimentación' : 'Nueva alimentación'}</h3>
      {children}

      <Campo
        id="fecha-alimentacion"
        name="fecha"
        etiqueta="Fecha"
        type="date"
        required
        max={hoy()}
        value={datos.fecha}
        onChange={cambiar}
        error={errores.fecha}
      />
      <Desplegable
        id="tipo"
        etiqueta="Tipo"
        opciones={tiposAlimentacion}
        value={datos.tipo}
        onChange={cambiar}
        error={errores.tipo}
      />
      <Campo
        id="cantidad"
        name="cantidad"
        etiqueta="Cantidad"
        type="number"
        required
        min="0.01"
        max="9999.99"
        step="0.01"
        inputMode="decimal"
        value={datos.cantidad}
        onChange={cambiar}
        error={errores.cantidad}
      />

      <Desplegable
        id="unidad"
        etiqueta="Unidad"
        opciones={unidadesAlimentacion}
        value={datos.unidad}
        onChange={cambiar}
        error={errores.unidad}
      />

      <div>
        <label htmlFor="observaciones-alimentacion" className="block text-sm font-bold text-gris">
          Observaciones
        </label>
        {/* id propio: los tres formularios pueden estar abiertos a la vez en la ficha */}
        <textarea
          id="observaciones-alimentacion"
          name="observaciones"
          rows={3}
          maxLength={2000}
          value={datos.observaciones}
          onChange={cambiar}
          aria-invalid={errores.observaciones ? true : undefined}
          aria-describedby={errores.observaciones ? 'observaciones-alimentacion-error' : undefined}
          className="mt-1 block w-full rounded-lg border border-borde-control bg-white p-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra aria-[invalid=true]:border-rojo"
        />
        {errores.observaciones && (
          <p id="observaciones-alimentacion-error" className="mt-1 text-sm font-semibold text-rojo">
            {errores.observaciones}
          </p>
        )}
      </div>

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
          {cargando ? 'Guardando…' : 'Guardar alimentación'}
        </button>

        {/* Solo dentro de una ficha emergente: en la ficha de la colmena el formulario va en la página */}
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
