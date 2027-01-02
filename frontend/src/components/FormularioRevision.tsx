import { useState, type SubmitEvent } from 'react'
import { isAxiosError } from 'axios'
import api from '../api/client'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import { nivelesVarroa, temperamentos, estadosGenerales, hoy, datosIniciales } from '../datos/revisiones'
import Campo, { type EventoCampo } from './Campo'
import Desplegable from './Desplegable'
import type { Revision } from '../tipos'

// Es una función y no una constante para que hoy() se calcule cada vez que se vacía el formulario
function formularioVacio(): {
  fecha: string
  reina_vista: boolean
  hay_puesta: boolean
  cuadros_cria: string | number
  cuadros_miel: string | number
  nivel_varroa: string
  temperamento: string
  estado_general: string
  observaciones: string
} {
  return {
    fecha: hoy(),
    reina_vista: false,
    hay_puesta: false,
    cuadros_cria: '',
    cuadros_miel: '',
    nivel_varroa: '', // '' = no se midió; Laravel convierte '' en null al recibirlo
    temperamento: '',
    estado_general: 'bueno', // el mismo valor por defecto que en la migración
    observaciones: '',
  }
}

// Alta de una revisión desde la ficha de su colmena (FU-08) o, con inicial, corrección de una ya guardada
export default function FormularioRevision({
  colmenaId,
  inicial,
  onCreada,
  onCancelar,
}: {
  colmenaId?: number
  inicial?: Revision
  onCreada: (revision: Revision) => void
  onCancelar?: () => void
}) {
  const [datos, setDatos] = useState(() => datosIniciales(formularioVacio(), inicial))
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [cargando, setCargando] = useState(false)

  function cambiar(e: EventoCampo) {
    const { name, type } = e.target
    // En una casilla lo que cuenta es si está marcada (true/false), no su value
    const value = type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value
    setDatos({ ...datos, [name]: value })
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorGeneral('')
    setErrores({})
    setCargando(true)

    try {
      // La ficha añade (o sustituye) la revisión en el historial; al crear, el formulario queda vacío para anotar otra
      const { data } = inicial
        ? await api.put<Revision>(`/revisiones/${inicial.id}`, datos)
        : await api.post<Revision>(`/colmenas/${colmenaId}/revisiones`, datos)
      onCreada(data)
      if (!inicial) setDatos(formularioVacio())
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 422) {
        // Laravel devuelve { campo: [mensajes] }: mostramos el primero de cada campo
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
      <h3 className="text-lg font-bold">{inicial ? 'Corregir revisión' : 'Nueva revisión'}</h3>

      <Campo
        id="fecha"
        name="fecha"
        etiqueta="Fecha"
        type="date"
        required
        max={hoy()} // el navegador no deja elegir días futuros (el backend también lo comprueba)
        value={datos.fecha}
        onChange={cambiar}
        error={errores.fecha}
      />

      {/* Casilla de ejemplo: la etiqueta envuelve al input, así pulsar el texto también la marca */}
      <label className="flex min-h-12 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          name="reina_vista"
          checked={datos.reina_vista}
          onChange={cambiar}
          className="size-6 accent-miel"
        />
        He visto la reina
      </label>

      <label className="flex min-h-12 items-center gap-3 font-semibold">
        <input
          type="checkbox"
          name="hay_puesta"
          checked={datos.hay_puesta}
          onChange={cambiar}
          className="size-6 accent-miel"
        />
        Hay puesta (huevos o cría joven)
      </label>

      <Campo
        id="cuadros_cria"
        name="cuadros_cria"
        etiqueta="Cuadros de cría"
        type="number"
        min={0}
        max={30}
        ayuda="Opcional"
        value={datos.cuadros_cria}
        onChange={cambiar}
        error={errores.cuadros_cria}
        inputMode="numeric"
      />
      <Campo
        id="cuadros_miel"
        name="cuadros_miel"
        etiqueta="Cuadros de miel"
        type="number"
        min={0}
        max={30}
        ayuda="Opcional"
        value={datos.cuadros_miel}
        onChange={cambiar}
        error={errores.cuadros_miel}
        inputMode="numeric"
      />

      {/* Los tres desplegables son iguales salvo el campo y sus opciones */}
      <Desplegable
        id="nivel_varroa"
        etiqueta="Nivel de varroa"
        opciones={nivelesVarroa}
        opcional
        value={datos.nivel_varroa}
        onChange={cambiar}
        error={errores.nivel_varroa}
      />
      <Desplegable
        id="temperamento"
        etiqueta="Temperamento"
        opciones={temperamentos}
        opcional
        value={datos.temperamento}
        onChange={cambiar}
        error={errores.temperamento}
      />
      <Desplegable
        id="estado_general"
        etiqueta="Estado general"
        opciones={estadosGenerales}
        value={datos.estado_general}
        onChange={cambiar}
        error={errores.estado_general}
      />

      <div>
        <label htmlFor="observaciones" className="block text-sm font-bold text-gris">
          Observaciones
        </label>
        <textarea
          id="observaciones"
          name="observaciones"
          rows={3}
          maxLength={2000}
          value={datos.observaciones}
          onChange={cambiar}
          aria-invalid={errores.observaciones ? true : undefined}
          aria-describedby={errores.observaciones ? 'observaciones-error' : undefined}
          className="mt-1 block w-full rounded-lg border border-borde-control bg-white p-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra aria-[invalid=true]:border-rojo"
        />
        {errores.observaciones && (
          <p id="observaciones-error" className="mt-1 text-sm font-semibold text-rojo">
            {errores.observaciones}
          </p>
        )}
      </div>

      <p
        role="alert"
        className={
          errorGeneral ? 'rounded-lg bg-[#f8e1df] px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'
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
          {cargando ? 'Guardando…' : 'Guardar revisión'}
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
