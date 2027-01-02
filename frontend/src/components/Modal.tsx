import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'

// closedby="any" ya cierra al pulsar fuera; Safari aún no lo admite y ahí lo hacemos a mano
const sinClosedBy = typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)

// Ficha emergente sobre la pantalla nublada. <dialog> con showModal() ya trae lo difícil:
// el resto de la página queda inerte, el foco se queda dentro y Esc la cierra.
// Se pinta solo mientras está abierta: el padre la quita del DOM con onCerrar
export default function Modal({
  titulo,
  onCerrar,
  children,
}: {
  titulo: string
  onCerrar: () => void
  children: ReactNode
}) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const pulsadoFuera = useRef(false)

  // Pulsar en lo nublado (el ::backdrop) llega como clic en el propio <dialog>: se mira si fue fuera de la tarjeta
  function estaFuera(e: MouseEvent) {
    const tarjeta = dialogo.current!.getBoundingClientRect()
    return (
      e.clientX < tarjeta.left ||
      e.clientX > tarjeta.right ||
      e.clientY < tarjeta.top ||
      e.clientY > tarjeta.bottom
    )
  }

  // Hay que empezar Y terminar fuera: así no se cierra al seleccionar texto de un campo y soltar el ratón fuera.
  // Un "clic" con teclado (Enter en un botón) no pasa por mousedown, así que nunca cierra la ficha
  function clicFuera(e: MouseEvent) {
    if (pulsadoFuera.current && estaFuera(e)) {
      onCerrar()
    }
    pulsadoFuera.current = false
  }

  // useLayoutEffect y no useEffect: su limpieza se ejecuta ANTES de que React quite el <dialog> del DOM.
  // Cerrarlo mientras sigue en la página hace que el navegador devuelva el foco al botón que la abrió
  useLayoutEffect(() => {
    const elemento = dialogo.current!
    elemento.showModal()
    // Foco al primer campo o botón: si no, Chrome lo pone en la zona con scroll, que también se puede enfocar
    elemento.querySelector<HTMLElement>('input, select, textarea, button')?.focus()
    return () => elemento.close()
  }, [])

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="modal-titulo"
      closedby="any"
      // El evento close llega un instante después de cerrar. En desarrollo, StrictMode monta, desmonta y
      // vuelve a montar: el close del desmontaje llega con la ficha ya abierta otra vez, y se ignora
      onClose={() => !dialogo.current?.open && onCerrar()}
      onMouseDown={sinClosedBy ? (e) => (pulsadoFuera.current = estaFuera(e)) : undefined}
      onClick={sinClosedBy ? clicFuera : undefined}
      // La ficha no hace scroll: el título queda fijo y solo se desplaza el contenido de debajo.
      // open:flex y no flex: con flex siempre, el <dialog> cerrado dejaría de estar oculto.
      // overscroll-contain + backdrop:overflow-hidden: el scroll sobre lo nublado o dentro de la ficha no mueve la página de detrás
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-xl flex-col overflow-hidden overscroll-contain rounded-2xl border border-white/60 bg-white/85 p-0 text-pizarra shadow-2xl backdrop-blur-md backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-pizarra/30 backdrop:backdrop-blur-sm open:flex"
    >
      <h2 id="modal-titulo" className="shrink-0 px-5 pt-5 pr-16 pb-3 text-xl font-bold md:px-6 md:pt-6">
        {titulo}
      </h2>
      {/* Zona con scroll: barra fina del color de los bordes y dentro de la tarjeta, sin tocar las esquinas.
          Los formularios traen su propia tarjeta blanca y su título: aquí se aplanan y se ocultan */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-5 [scrollbar-color:var(--color-borde-control)_transparent] [scrollbar-width:thin] md:px-6 md:pb-6 [&>form]:m-0 [&>form]:max-w-none [&>form]:bg-transparent [&>form]:p-0 [&>form]:shadow-none [&>form>h2]:hidden [&>form>h3]:hidden">
        {children}
      </div>
      {/* Va al final del HTML para que el foco empiece en el primer campo, no en la X */}
      <button
        type="button"
        onClick={onCerrar}
        aria-label="Cerrar"
        className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-lg text-gris hover:bg-pizarra/5 hover:text-pizarra"
      >
        <X size={22} aria-hidden="true" />
      </button>
    </dialog>
  )
}
