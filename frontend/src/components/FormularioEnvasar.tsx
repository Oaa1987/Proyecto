import { useState, type SubmitEvent } from 'react'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import Campo from './Campo'
import type { Material } from '../tipos'

// Envasar: de cada material marcado se gasta uno por bote llenado. Devuelve el inventario entero
export default function FormularioEnvasar({
  envasado,
  onGuardado,
  onCancelar,
}: {
  envasado: Material[]
  onGuardado: (materiales: Material[]) => void
  onCancelar: () => void
}) {
  const [botes, setBotes] = useState<number | string>('')
  const [marcados, setMarcados] = useState<number[]>([])
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  function marcar(id: number, marcado: boolean) {
    setMarcados((lista) => (marcado ? [...lista, id] : lista.filter((otro) => otro !== id)))
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    if (marcados.length === 0) {
      setError('Marca al menos un material.')
      return
    }
    setCargando(true)
    try {
      const { data } = await api.post<Material[]>('/materiales/envasar', { botes, materiales: marcados })
      onGuardado(data)
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setCargando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Campo
        id="botes"
        name="botes"
        etiqueta="Botes llenados"
        type="number"
        inputMode="numeric"
        required
        min={1}
        max={10000}
        value={botes}
        onChange={(e) => setBotes(e.target.value)}
      />

      <fieldset>
        <legend className="text-sm font-bold text-gris">Se gasta uno de cada bote:</legend>
        {envasado.map(({ id, nombre, medida, cantidad }) => (
          <label key={id} className="flex min-h-12 items-center gap-3 font-semibold">
            <input
              type="checkbox"
              checked={marcados.includes(id)}
              onChange={(e) => marcar(id, e.target.checked)}
              className="size-6 accent-miel"
            />
            <span>
              {medida ? `${nombre} ${medida}` : nombre}{' '}
              <span className="font-normal text-gris">(quedan {cantidad})</span>
            </span>
          </label>
        ))}
      </fieldset>

      <p
        role="alert"
        className={error ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'}
      >
        {error}
      </p>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={cargando}
          className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60 md:min-h-13"
        >
          {cargando ? 'Guardando…' : 'Descontar'}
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
