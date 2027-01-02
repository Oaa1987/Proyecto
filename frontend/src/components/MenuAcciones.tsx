import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Ellipsis } from 'lucide-react'

// Botón "⋯" con un desplegable de acciones; con `texto`, es un botón con nombre ("Editar perfil ▾").
// acciones: [{ texto, onClick }] o [{ texto, to }] para enlaces; peligro: true la pinta en rojo y separada.
// etiqueta: nombre del botón "⋯" para el lector de pantalla (con texto no hace falta).
type Accion = { texto: string; peligro?: boolean; onClick?: () => void; to?: string }

// claseBoton: otro aspecto para el botón con texto (por ejemplo, el título de un panal del historial)
export default function MenuAcciones({
  etiqueta,
  texto,
  claseBoton,
  acciones,
}: {
  etiqueta?: string
  texto?: string
  claseBoton?: string
  acciones: Accion[]
}) {
  const [abierto, setAbierto] = useState(false)
  // Posición del desplegable respecto al botón, calculada al abrir para que nunca se salga de la pantalla
  const [izquierda, setIzquierda] = useState(0)
  const contenedor = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const idLista = useId()

  // Abierto, se cierra al pulsar fuera o con Esc (y el foco vuelve al botón)
  useEffect(() => {
    if (!abierto) {
      return
    }
    function pulsarFuera(e: PointerEvent) {
      if (!contenedor.current?.contains(e.target as Node)) {
        setAbierto(false)
      }
    }
    function teclaEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setAbierto(false)
        boton.current?.focus()
      }
    }
    document.addEventListener('pointerdown', pulsarFuera)
    document.addEventListener('keydown', teclaEsc)
    return () => {
      document.removeEventListener('pointerdown', pulsarFuera)
      document.removeEventListener('keydown', teclaEsc)
    }
  }, [abierto])

  // Lo normal es alinear el menú al borde derecho del botón. Si el botón queda a la izquierda, el menú se
  // saldría: entonces se desplaza lo justo para quedar dentro del <main>. Del <main> y no de la ventana:
  // su overflow recorta lo que sobresale, y el menú quedaría como escondido tras la barra lateral.
  // shortcut: se calcula al abrir; si la ventana cambia de tamaño con el menú abierto, no se recoloca
  function alternar() {
    if (!abierto) {
      const boton = contenedor.current!.getBoundingClientRect()
      const zona = contenedor.current!.closest('main')?.getBoundingClientRect() ?? {
        left: 0,
        right: window.innerWidth,
      }
      const margen = 16
      const ancho = Math.min(256, zona.right - zona.left - 2 * margen) // w-64, o menos en pantallas mínimas
      const posicion = Math.min(
        Math.max(zona.left + margen, boton.right - ancho),
        zona.right - margen - ancho,
      )
      setIzquierda(posicion - boton.left)
    }
    setAbierto(!abierto)
  }

  // El foco pasa al botón antes de la acción: si abre una ficha, al cerrarla el foco vuelve aquí
  function elegir(accion: Accion) {
    setAbierto(false)
    boton.current?.focus()
    accion.onClick?.()
  }

  const claseOpcion = 'flex min-h-12 w-full items-center px-4 text-left font-semibold hover:bg-pizarra/5'

  return (
    <div
      ref={contenedor}
      // w-fit: el menú se alinea con el botón aunque el contenedor sea un bloque (un título, por ejemplo)
      className="relative w-fit"
      // Al salir con el tabulador del menú, se cierra
      onBlur={(e) => !contenedor.current?.contains(e.relatedTarget) && setAbierto(false)}
    >
      <button
        ref={boton}
        type="button"
        onClick={alternar}
        aria-label={texto ? undefined : etiqueta}
        aria-expanded={abierto}
        aria-controls={idLista}
        className={
          texto
            ? (claseBoton ??
              'flex min-h-12 items-center gap-2 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95')
            : 'flex size-12 items-center justify-center rounded-lg border border-pizarra bg-white text-pizarra hover:bg-pizarra/5 aria-expanded:bg-pizarra/5'
        }
      >
        {texto ? (
          <>
            {texto}
            {/* La flecha gira al abrir */}
            <ChevronDown
              size={20}
              aria-hidden="true"
              className={abierto ? 'rotate-180 transition-transform' : 'transition-transform'}
            />
          </>
        ) : (
          <Ellipsis size={22} aria-hidden="true" />
        )}
      </button>

      {abierto && (
        <ul
          id={idLista}
          style={{ left: izquierda }}
          // font-texto text-base: dentro de un título heredaría su letra (Fredoka, más grande)
          className="absolute top-full z-10 mt-2 w-64 font-texto text-base max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-borde bg-white py-1 shadow-lg"
        >
          {acciones.map((accion) => (
            <li key={accion.texto} className={accion.peligro ? 'mt-1 border-t border-borde pt-1' : undefined}>
              {accion.to ? (
                <Link to={accion.to} className={claseOpcion}>
                  {accion.texto}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => elegir(accion)}
                  className={`${claseOpcion} ${accion.peligro ? 'text-rojo' : ''}`}
                >
                  {accion.texto}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
