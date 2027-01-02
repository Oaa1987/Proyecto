import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { formatearFecha, hoy } from '../datos/revisiones'
import type { Tarea } from '../tipos'

// Lista de tareas de MaIA con su casilla. La usan la página de MaIA y el panel;
// sin onBorrar (en el panel) no sale la papelera
export default function ListaTareas({
  tareas,
  onMarcar,
  onBorrar,
}: {
  tareas: Tarea[]
  onMarcar: (tarea: Tarea, hecha: boolean) => void
  /** siguienteId: la tarea que recibe el foco al borrar esta */
  onBorrar?: (tarea: Tarea, siguienteId?: number) => void
}) {
  const hoyTexto = hoy()

  return (
    <ul className="grid gap-3">
      {tareas.map((tarea, i) => {
        // Las fechas "AAAA-MM-DD" se comparan bien como texto
        const atrasada = !tarea.hecha && tarea.fecha && tarea.fecha < hoyTexto

        return (
          <li key={tarea.id} className="flex items-start gap-3 rounded-xl bg-white p-4 shadow-sm">
            {/* Casilla nativa: teclado, lector de pantalla y color de Nectara (accent-color) sin hacer nada más */}
            <input
              id={`tarea-${tarea.id}`}
              type="checkbox"
              checked={tarea.hecha}
              onChange={(e) => onMarcar(tarea, e.target.checked)}
              // 48 px: el doble del mínimo de WCAG (24 px), fácil de tocar también con guantes
              className="mt-0.5 size-12 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <label
                htmlFor={`tarea-${tarea.id}`}
                className={`block font-bold ${tarea.hecha ? 'text-gris line-through' : ''}`}
              >
                {tarea.titulo}
              </label>
              {tarea.detalle && <p className="text-sm text-gris">{tarea.detalle}</p>}
              {(tarea.fecha || tarea.colmena) && (
                <p className="mt-1 flex flex-wrap gap-x-3 text-sm">
                  {tarea.fecha && (
                    <span className={atrasada ? 'font-semibold text-rojo' : 'text-gris'}>
                      {atrasada ? 'Atrasada: ' : 'Para el '}
                      {formatearFecha(tarea.fecha)}
                    </span>
                  )}
                  {tarea.colmena && (
                    <Link
                      to={`/colmenas/${tarea.colmena.id}`}
                      className="font-semibold text-miel-oscuro underline"
                    >
                      {tarea.colmena.codigo} · {tarea.colmena.apiario.nombre}
                    </Link>
                  )}
                </p>
              )}
            </div>
            {onBorrar && (
              <button
                type="button"
                onClick={() => onBorrar(tarea, (tareas[i + 1] ?? tareas[i - 1])?.id)}
                aria-label={`Borrar la tarea: ${tarea.titulo}`}
                title="Borrar"
                className="flex size-12 shrink-0 items-center justify-center rounded-lg text-gris hover:bg-pizarra/5 hover:text-rojo"
              >
                {/* Mismo tamaño que la casilla de marcar: 48 px */}
                <Trash2 size={40} aria-hidden="true" />
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
