import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import Campo from '../components/Campo'

const ordenCampos = ['nombre', 'ubicacion', 'latitud', 'longitud', 'descripcion']

const formularioVacio = {
  nombre: '',
  ubicacion: '',
  latitud: '',
  longitud: '',
  descripcion: '',
}   

// Alta de un apiario (RF-08)
export default function NuevoApiario() {
  const navigate = useNavigate()

  const [datos, setDatos] = useState(formularioVacio)
  const [errores, setErrores] = useState({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    document.title = 'Nuevo apiario · Nectara'
  }, [])

  // Lleva el foco al primer campo con error para que se pueda corregir enseguida
  useEffect(() => {
    const primero = ordenCampos.find((campo) => errores[campo])
    if (primero) {
      document.getElementById(primero)?.focus()
    }
  }, [errores])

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
      // Al guardar, directos a la ficha del apiario nuevo para añadirle colmenas
      const { data } = await api.post('/apiarios', datos)
      navigate(`/apiarios/${data.id}`)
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
    <>
      <h1 className="mb-4 text-[28px]">Nuevo apiario</h1>

      {/* max-w-xl: en pantallas grandes, un formulario muy ancho cuesta de leer */}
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

        {/* Latitud y longitud, una al lado de la otra desde tablet.
            inputMode="decimal": en el móvil abre el teclado numérico con punto */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            id="latitud"
            name="latitud"
            etiqueta="Latitud"
            type="number"
            step="any"
            min={-90}
            max={90}
            inputMode="decimal"
            value={datos.latitud}
            onChange={cambiar}
            ayuda="Opcional. Ejemplo: 42.43"
            error={errores.latitud}
          />
          <Campo
            id="longitud"
            name="longitud"
            etiqueta="Longitud"
            type="number"
            step="any"
            min={-180}
            max={180}
            inputMode="decimal"
            value={datos.longitud}
            onChange={cambiar}
            ayuda="Opcional. Ejemplo: -7.51"
            error={errores.longitud}
          />
        </div>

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
            className="mt-1 block w-full rounded-lg border border-borde-control bg-white p-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-miel aria-[invalid=true]:border-rojo"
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
            {cargando ? 'Guardando…' : 'Guardar apiario'}
          </button>
          <Link
            to="/apiarios"
            className="flex min-h-12 items-center justify-center rounded-lg px-4 font-bold text-pizarra hover:bg-crema md:min-h-[52px]"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </>
  )
}
