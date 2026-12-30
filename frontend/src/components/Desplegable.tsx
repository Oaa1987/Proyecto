import type { ComponentProps } from 'react'

const claseControl =
  'mt-1 block w-full min-h-12 rounded-lg border border-borde-control bg-white px-3 text-base text-pizarra ' +
  'focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra aria-[invalid=true]:border-rojo'

// <select> con su etiqueta y su error. opciones es un objeto { valorBD: 'Texto' } de la carpeta datos/.
// Si es opcional, la primera opción es "Sin anotar" (valor '', que llega a la BD como null)
export default function Desplegable({
  id,
  etiqueta,
  opciones,
  opcional = false,
  error,
  ...props
}: {
  id: string
  etiqueta: string
  opciones: Record<string, string>
  opcional?: boolean
  error?: string
} & ComponentProps<'select'>) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold text-gris">
        {etiqueta}
      </label>
      <select
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={claseControl}
        {...props}
      >
        {opcional && <option value="">Sin anotar</option>}
        {/* Un objeto no tiene .map(): Object.entries lo convierte en [[valor, texto], ...] */}
        {Object.entries(opciones).map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-rojo">
          {error}
        </p>
      )}
    </div>
  )
}
