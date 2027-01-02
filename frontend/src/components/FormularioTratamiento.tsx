import { useState, type SubmitEvent, type ReactNode } from 'react'
import { isAxiosError } from 'axios'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import { datosIniciales, hoy } from '../datos/revisiones'
import { motivosTratamiento } from '../datos/tratamientos'
import Campo, { type EventoCampo } from './Campo'
import Desplegable from './Desplegable'
import type { Tratamiento } from '../tipos'

function formularioVacio() {
  return {
    producto: '',
    materia_activa: '',
    motivo: 'varroa', // el mismo valor por defecto que en la migración
    dosis: '',
    fecha_inicio: hoy(),
    fecha_fin: '', // vacía = tratamiento en curso (RF-21); Laravel convierte '' en null
    observaciones: '',
  }
}

// Alta de un tratamiento: en una colmena(FU-09) o en varias del apiario(RF-21).
// Con inicial, corrige un tratamiento ya guardado (enviar hará el PUT).
// R: lo que devuelve la API, un tratamiento o, en varias colmenas, la lista
export default function FormularioTratamiento<R = Tratamiento>({
  enviar,
  inicial,
  onCreado,
  onCancelar,
  children,
}: {
  enviar: (datos: ReturnType<typeof formularioVacio>) => Promise<{ data: R }>
  inicial?: Tratamiento
  onCreado: (data: R) => void
  onCancelar?: () => void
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
      const { data } = await enviar(datos)
      onCreado(data)
      if (!inicial) setDatos(formularioVacio())
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 422) {
        const porCampo = erroresPorCampo(err)
        setErrores(porCampo)
        // El error de la lista de colmenas (RF-21) no tiene campo propio: va en el aviso general
        setErrorGeneral(porCampo.colmenas ?? 'Revisa los campos marcados.')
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
      {/* h2: en la ficha del apiario va justo después del h1; sin saltar niveles */}
      <h2 className="text-lg font-bold">{inicial ? 'Corregir tratamiento' : 'Nuevo tratamiento'}</h2>
      {children}

      <Campo
        id="producto"
        name="producto"
        etiqueta="Producto"
        required
        maxLength={100}
        placeholder="Por ejemplo, Apivar"
        value={datos.producto}
        onChange={cambiar}
        error={errores.producto}
      />
      <Campo
        id="materia_activa"
        name="materia_activa"
        etiqueta="Materia activa"
        ayuda="Opcional. Por ejemplo, amitraz"
        maxLength={100}
        value={datos.materia_activa}
        onChange={cambiar}
        error={errores.materia_activa}
      />
      <Desplegable
        id="motivo"
        etiqueta="Motivo"
        opciones={motivosTratamiento}
        value={datos.motivo}
        onChange={cambiar}
        error={errores.motivo}
      />
      <Campo
        id="dosis"
        name="dosis"
        etiqueta="Dosis"
        ayuda="Opcional. Por ejemplo, 2 tiras"
        maxLength={50}
        value={datos.dosis}
        onChange={cambiar}
        error={errores.dosis}
      />
      <Campo
        id="fecha_inicio"
        name="fecha_inicio"
        etiqueta="Fecha de inicio"
        type="date"
        required
        max={hoy()}
        value={datos.fecha_inicio}
        onChange={cambiar}
        error={errores.fecha_inicio}
      />
      <Campo
        id="fecha_fin"
        name="fecha_fin"
        etiqueta="Fecha de fin"
        type="date"
        ayuda="Opcional. Puede ser el fin previsto; deja fecha vacía si aún no lo sabes"
        min={datos.fecha_inicio} // el navegador no deja elegir un fin anterior al inicio (el backend también lo comprueba)
        value={datos.fecha_fin}
        onChange={cambiar}
        error={errores.fecha_fin}
      />

      <div>
        <label htmlFor="observaciones-tratamiento" className="block text-sm font-bold text-gris">
          Observaciones
        </label>
        {/* id distinto del de la revisión: los dos formularios pueden estar abiertos a la vez en la ficha */}
        <textarea
          id="observaciones-tratamiento"
          name="observaciones"
          rows={3}
          maxLength={2000}
          value={datos.observaciones}
          onChange={cambiar}
          aria-invalid={errores.observaciones ? true : undefined}
          aria-describedby={errores.observaciones ? 'observaciones-tratamiento-error' : undefined}
          className="mt-1 block w-full rounded-lg border border-borde-control bg-white p-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra aria-[invalid=true]:border-rojo"
        />
        {errores.observaciones && (
          <p id="observaciones-tratamiento-error" className="mt-1 text-sm font-semibold text-rojo">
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
          {cargando ? 'Guardando…' : 'Guardar tratamiento'}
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
