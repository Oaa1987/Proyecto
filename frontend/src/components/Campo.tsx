import { useState, type ChangeEvent, type ComponentProps, type ReactNode } from 'react'
import { Eye, EyeOff } from 'lucide-react'

/** El onChange que comparten Campo, Desplegable y los textarea de los formularios */
export type EventoCampo = ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>

const claseInput =
  'mt-1 block w-full min-h-12 rounded-lg border border-borde-control bg-white px-3 text-base text-pizarra ' +
  'focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra ' +
  'aria-[invalid=true]:border-rojo'

// Campo de formulario con su etiqueta, un texto de ayuda opcional y su mensaje de error.
// Si es de contraseña, añade un botón para mostrarla (útil con guantes o con sol en la pantalla).
// Las props que se pasen (aria-*, autoComplete...) se aplican al input y mandan sobre las de aquí
export default function Campo({
  id,
  etiqueta,
  ayuda,
  error,
  type = 'text',
  ...props
}: {
  id: string
  etiqueta: string
  ayuda?: ReactNode
  error?: string
} & ComponentProps<'input'>) {
  const [verPassword, setVerPassword] = useState(false)
  const esPassword = type === 'password'

  const descritoPor = [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(' ')

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold text-gris">
        {etiqueta}
      </label>

      <div className="relative">
        <input
          id={id}
          type={esPassword && verPassword ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={descritoPor || undefined}
          className={esPassword ? `${claseInput} pr-12` : claseInput}
          {...props}
        />
        {esPassword && (
          <button
            type="button"
            onClick={() => setVerPassword(!verPassword)}
            aria-pressed={verPassword}
            aria-label={`Mostrar ${etiqueta.toLowerCase()}`}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-gris hover:bg-pizarra/5 hover:text-pizarra"
          >
            {verPassword ? <EyeOff size={22} strokeWidth={2} /> : <Eye size={22} strokeWidth={2} />}
          </button>
        )}
      </div>

      {ayuda && (
        <p id={`${id}-ayuda`} className="mt-1 text-sm text-gris">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-rojo">
          {error}
        </p>
      )}
    </div>
  )
}
