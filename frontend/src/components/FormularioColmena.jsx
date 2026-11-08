import { useState } from 'react'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import { tiposColmena } from '../datos/colmenas'
import Campo from './Campo'

const formularioVacio = {
  codigo: '',
  tipo: 'langstroth', // el mismo valor por defecto que en la migración
  fecha_alta: '',
  notas: '',
}

const claseControl =
  'mt-1 block w-full min-h-12 rounded-lg border border-borde-control bg-white px-3 text-base text-pizarra ' +
  'focus:border-miel focus:outline-none focus:ring-2 focus:ring-miel aria-[invalid=true]:border-rojo'

// Alta de una colmena desde la ficha de su apiario
export default function FormularioColmena({ apiarioId, onCreada }) {
  const [datos, setDatos] = useState(formularioVacio)
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [cargando, setCargando] = useState(false)

  function cambiar(e) {
    const { name, value } = e.target
    setDatos({ ...datos, [name]: value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrorGeneral('')
    setErrores({})
    setCargando(true)

    try {
      // La ficha añade la colmena a su lista; el formulario queda vacío para dar de alta otra
      const { data } = await api.post(`/apiarios/${apiarioId}/colmenas`, datos)
      onCreada(data)
      setDatos(formularioVacio)
    } catch (err) {
      if (err.response?.status === 422) {
        // Laravel devuelve { campo: [mensajes] }: mostramos el primero de cada campo
        const porCampo = {}
        for (const [campo, mensajes] of Object.entries(err.response.data.errors)) {
          porCampo[campo] = mensajes[0]
        }
        setErrores(porCampo)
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
      className="mt-6 flex max-w-xl flex-col gap-4 rounded-xl bg-white p-4 shadow-sm"
    >
      <h3 className="text-lg font-bold">Nueva colmena</h3>

      <Campo
        id="codigo"
        name="codigo"
        etiqueta="Código"
        required
        maxLength={30}
        value={datos.codigo}
        onChange={cambiar}
        ayuda="Ejemplo: C-01"
        error={errores.codigo}
      />

      {/* Campo solo pinta <input>: el tipo es un desplegable */}
      <div>
        <label htmlFor="tipo" className="block text-sm font-bold text-gris">
          Tipo
        </label>
        <select
          id="tipo"
          name="tipo"
          value={datos.tipo}
          onChange={cambiar}
          aria-invalid={errores.tipo ? true : undefined}
          className={claseControl}
        >
          {/* La clave se guarda en la BD; la etiqueta es lo que ve el usuario */}
          {Object.entries(tiposColmena).map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
        {errores.tipo && <p className="mt-1 text-sm font-semibold text-rojo">{errores.tipo}</p>}
      </div>

      <Campo
        id="fecha_alta"
        name="fecha_alta"
        etiqueta="Fecha de alta"
        type="date"
        value={datos.fecha_alta}
        onChange={cambiar}
        ayuda="Opcional"
        error={errores.fecha_alta}
      />

      <div>
        <label htmlFor="notas" className="block text-sm font-bold text-gris">
          Notas
        </label>
        <textarea
          id="notas"
          name="notas"
          rows={3}
          maxLength={2000}
          value={datos.notas}
          onChange={cambiar}
          aria-invalid={errores.notas ? true : undefined}
          aria-describedby={errores.notas ? 'notas-error' : undefined}
          className="mt-1 block w-full rounded-lg border border-borde-control bg-white p-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-miel aria-[invalid=true]:border-rojo"
        />
        {errores.notas && (
          <p id="notas-error" className="mt-1 text-sm font-semibold text-rojo">
            {errores.notas}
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

      <button
        type="submit"
        disabled={cargando}
        className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
      >
        {cargando ? 'Guardando…' : 'Añadir colmena'}
      </button>
    </form>
  )
}
