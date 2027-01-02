import { useEffect, useState, type SubmitEvent } from 'react'
import { isAxiosError } from 'axios'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import { gruposMaterial } from '../datos/materiales'
import Campo, { type EventoCampo } from './Campo'
import Desplegable from './Desplegable'
import type { GrupoMaterial, Material } from '../tipos'

const opcionesGrupo = Object.fromEntries(
  Object.entries(gruposMaterial).map(([valor, { titulo }]) => [valor, titulo]),
)

const ordenCampos = ['grupo', 'nombre', 'medida', 'cantidad', 'minimo', 'precio', 'proveedor', 'notas']

// Alta y corrección de un material de la Base: quien lo usa decide a qué ruta se envía con enviar
// Los números llegan de los campos como texto; '' en mínimo = nunca avisa
type DatosMaterial = {
  grupo: GrupoMaterial
  nombre: string
  medida: string
  cantidad: number | string
  minimo: number | string
  precio: string
  proveedor: string
  notas: string
}

export default function FormularioMaterial({
  inicial,
  textoBoton,
  enviar,
  onGuardado,
  onCancelar,
}: {
  inicial?: Material
  textoBoton: string
  enviar: (datos: DatosMaterial) => Promise<{ data: Material }>
  onGuardado: (material: Material) => void
  onCancelar: () => void
}) {
  const [datos, setDatos] = useState<DatosMaterial>({
    grupo: inicial?.grupo ?? 'colmenar',
    nombre: inicial?.nombre ?? '',
    medida: inicial?.medida ?? '',
    cantidad: inicial?.cantidad ?? '',
    minimo: inicial?.minimo ?? '',
    precio: inicial?.precio ?? '',
    proveedor: inicial?.proveedor ?? '',
    notas: inicial?.notas ?? '',
  })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [cargando, setCargando] = useState(false)
  const { nombres, medidas } = gruposMaterial[datos.grupo]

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
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Desplegable
        id="grupo"
        etiqueta="Grupo"
        opciones={opcionesGrupo}
        value={datos.grupo}
        onChange={cambiar}
        error={errores.grupo}
      />

      {/* list + <datalist>: el navegador sugiere, pero se puede escribir cualquier otra cosa */}
      <Campo
        id="nombre"
        name="nombre"
        etiqueta="Material"
        required
        maxLength={100}
        list="nombres-material"
        autoComplete="off"
        value={datos.nombre}
        onChange={cambiar}
        ayuda={`Ejemplo: ${nombres[0]}`}
        error={errores.nombre}
      />
      <datalist id="nombres-material">
        {nombres.map((nombre) => (
          <option key={nombre} value={nombre} />
        ))}
      </datalist>

      <Campo
        id="medida"
        name="medida"
        etiqueta="Tipo o tamaño"
        maxLength={50}
        list="medidas-material"
        autoComplete="off"
        value={datos.medida}
        onChange={cambiar}
        ayuda={`Opcional. Ejemplo: ${medidas[1]}`}
        error={errores.medida}
      />
      <datalist id="medidas-material">
        {medidas.map((medida) => (
          <option key={medida} value={medida} />
        ))}
      </datalist>

      <Campo
        id="cantidad"
        name="cantidad"
        etiqueta="Cantidad"
        type="number"
        inputMode="numeric"
        required
        min={0}
        max={999999}
        value={datos.cantidad}
        onChange={cambiar}
        ayuda="En unidades. La cera, por láminas."
        error={errores.cantidad}
      />

      <Campo
        id="minimo"
        name="minimo"
        etiqueta="Avisar cuando queden"
        type="number"
        inputMode="numeric"
        min={0}
        max={999999}
        value={datos.minimo}
        onChange={cambiar}
        ayuda="Opcional. Con esa cantidad o menos, la Base marca «Queda poco»."
        error={errores.minimo}
      />

      <Campo
        id="precio"
        name="precio"
        etiqueta="Precio por unidad (€)"
        type="number"
        inputMode="decimal"
        min={0}
        max={999999.99}
        step={0.01}
        value={datos.precio}
        onChange={cambiar}
        ayuda="Opcional. Sirve para calcular el valor del inventario."
        error={errores.precio}
      />

      <Campo
        id="proveedor"
        name="proveedor"
        etiqueta="Proveedor"
        maxLength={100}
        value={datos.proveedor}
        onChange={cambiar}
        ayuda="Opcional. Dónde lo compras."
        error={errores.proveedor}
      />

      <div>
        <label htmlFor="notas" className="block text-sm font-bold text-gris">
          Notas
        </label>
        <textarea
          id="notas"
          name="notas"
          rows={2}
          maxLength={2000}
          value={datos.notas}
          onChange={cambiar}
          aria-invalid={errores.notas ? true : undefined}
          aria-describedby={errores.notas ? 'notas-error' : undefined}
          className="mt-1 block w-full rounded-lg border border-borde-control bg-white p-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra aria-invalid:border-rojo"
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
          errorGeneral ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'
        }
      >
        {errorGeneral}
      </p>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={cargando}
          className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-13"
        >
          {cargando ? 'Guardando…' : textoBoton}
        </button>
        <button
          type="button"
          onClick={onCancelar}
          className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5 md:min-h-13"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}
