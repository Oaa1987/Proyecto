import { useState, type SubmitEvent } from 'react'
import { isAxiosError } from 'axios'
import { erroresPorCampo, mensajeDeError } from '../api/errores'
import { tiposColmena, estadosColmena } from '../datos/colmenas'
import Campo, { type EventoCampo } from './Campo'
import Desplegable from './Desplegable'

// Lo que llega de los campos es texto; cantidad empieza en número. estado solo existe al editar
type DatosColmena = {
  codigo: string
  tipo: string
  fecha_alta: string
  notas: string
  cantidad: number | string
  estado?: string
}

const formularioVacio: DatosColmena = {
  codigo: '',
  tipo: 'langstroth', // el mismo valor por defecto que en la migración
  fecha_alta: '',
  notas: '',
  cantidad: 1, // solo al crear; al editar el backend lo ignora
}

// Texto bajo «Cuántas colmenas»: qué códigos saldrán. El backend hace la misma cuenta (StoreColmenaRequest::codigos)
function codigosQueSeCrean(codigo: string, cantidad: number | string): string {
  const total = Number(cantidad)
  if (!codigo || total < 2) {
    return 'De 1 a 50, numeradas a partir del código.'
  }
  const partes = codigo.match(/^(.*?)(\d+)$/)
  if (!partes) {
    return 'Para crear varias, el código tiene que terminar en número (por ejemplo, S-01).'
  }
  const [, prefijo, numero] = partes
  // padStart conserva los ceros de delante: S-09 → S-10
  const ultimo = String(Number(numero) + total - 1).padStart(numero.length, '0')
  return `De la ${codigo} a la ${prefijo}${ultimo}. Las que ya existan se saltan.`
}

const claseControl =
  'mt-1 block w-full min-h-12 rounded-lg border border-borde-control bg-white px-3 text-base text-pizarra ' +
  'focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra aria-[invalid=true]:border-rojo'

// Alta y edición de una colmena: quien lo usa decide a qué ruta se envía con enviar.
// R: lo que devuelve la API (al crear, la lista de colmenas nuevas; al editar, la colmena)
export default function FormularioColmena<R>({
  inicial,
  textoBoton,
  enviar,
  onGuardado,
  onCancelar,
}: {
  inicial?: Partial<DatosColmena>
  textoBoton: string
  enviar: (datos: DatosColmena) => Promise<{ data: R }>
  onGuardado: (data: R) => void
  onCancelar?: () => void
}) {
  const [datos, setDatos] = useState<DatosColmena>({ ...formularioVacio, ...inicial })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState('')
  const [cargando, setCargando] = useState(false)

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
      // Al crear, queda vacío para dar de alta otra; al editar, la ficha lo cierra
      const { data } = await enviar(datos)
      onGuardado(data)
      setDatos(formularioVacio)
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
      className="mt-6 flex max-w-xl flex-col gap-4 rounded-xl bg-white p-4 shadow-sm"
    >
      {/* Al editar, el título ya es el h1 "Editar colmena" de la página */}
      {!inicial && <h2 className="text-lg font-bold">Nuevas colmenas</h2>}

      <Campo
        id="codigo"
        name="codigo"
        etiqueta="Código"
        required
        maxLength={30}
        value={datos.codigo}
        onChange={cambiar}
        ayuda={inicial ? 'Ejemplo: C-01' : 'El de la primera. Ejemplo: C-01'}
        error={errores.codigo}
      />

      {!inicial && (
        <Campo
          id="cantidad"
          name="cantidad"
          etiqueta="Cuántas colmenas"
          type="number"
          required
          min={1}
          max={50}
          value={datos.cantidad}
          onChange={cambiar}
          ayuda={codigosQueSeCrean(datos.codigo, datos.cantidad)}
          error={errores.cantidad}
        />
      )}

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

      {/* Solo al editar (llega inicial): al crear, el backend siempre la deja "activa" */}
      {inicial && (
        <Desplegable
          id="estado"
          etiqueta="Estado"
          opciones={estadosColmena}
          value={datos.estado}
          onChange={cambiar}
          error={errores.estado}
        />
      )}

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
          className="mt-1 block w-full rounded-lg border border-borde-control bg-white p-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra aria-[invalid=true]:border-rojo"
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
          className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {cargando ? 'Guardando…' : textoBoton}
        </button>
        {/* Solo si quien usa el formulario sabe cerrarlo */}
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
