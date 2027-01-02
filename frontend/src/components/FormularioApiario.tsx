import { useEffect, useState, type SubmitEvent } from 'react'
import { isAxiosError } from 'axios'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import Campo, { type EventoCampo } from '../components/Campo'
import type { Apiario } from '../tipos'

const ordenCampos = ['nombre', 'ubicacion', 'descripcion']

const formularioVacio = {
  nombre: '',
  ubicacion: '',
  descripcion: '',
}
type DatosApiario = typeof formularioVacio

export default function FormularioApiario({
  inicial,
  textoBoton,
  enviar,
  onGuardado,
  onCancelar,
}: {
  inicial?: DatosApiario
  textoBoton: string
  enviar: (datos: DatosApiario) => Promise<{ data: Apiario }>
  onGuardado: (apiario: Apiario) => void
  onCancelar: () => void
}) {
  const [datos, setDatos] = useState({ ...formularioVacio, ...inicial })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [cargando, setCargando] = useState(false)

  // Lleva el foco al primer campo con error para que se pueda corregir enseguida
  useEffect(() => {
    const primero = ordenCampos.find((campo) => errores[campo])
    if (primero) {
      document.getElementById(primero)?.focus()
    }
  }, [errores])

  function cambiar(e: EventoCampo) {
    const { name, value } = e.target
    setDatos({ ...datos, [name]: value })
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorGeneral('')
    setErrores({})
    setCargando(true)

    try {
      const { data } = await enviar(datos)
      onGuardado(data)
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
    <form onSubmit={handleSubmit} className="flex max-w-xl flex-col gap-4">
      <Campo
        id="nombre"
        name="nombre"
        etiqueta="Nombre"
        required
        maxLength={100}
        value={datos.nombre}
        onChange={cambiar}
        error={errores.nombre}
      />

      <Campo
        id="ubicacion"
        name="ubicacion"
        etiqueta="Ubicación"
        type="text"
        maxLength={255}
        value={datos.ubicacion}
        onChange={cambiar}
        ayuda="Opcional. Ejemplo: Ribeira Sacra"
        error={errores.ubicacion}
      />

      {/* Campo solo pinta <input>: la descripción, al ser larga, va en un textarea */}
      <div>
        <label htmlFor="descripcion" className="block text-sm font-bold text-gris">
          Descripción
        </label>
        <textarea
          id="descripcion"
          name="descripcion"
          rows={3}
          maxLength={2000}
          value={datos.descripcion}
          onChange={cambiar}
          aria-invalid={errores.descripcion ? true : undefined}
          aria-describedby={errores.descripcion ? 'descripcion-error' : undefined}
          className="mt-1 block w-full rounded-lg border border-borde-control bg-white p-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra aria-[invalid=true]:border-rojo"
        />
        {errores.descripcion && (
          <p id="descripcion-error" className="mt-1 text-sm font-semibold text-rojo">
            {errores.descripcion}
          </p>
        )}
      </div>

      {/* role="alert" hace que el lector de pantalla lea el error en cuanto aparece */}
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
          {cargando ? 'Guardando…' : textoBoton}
        </button>
        <button
          type="button"
          onClick={onCancelar}
          className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5 md:min-h-[52px]"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}
