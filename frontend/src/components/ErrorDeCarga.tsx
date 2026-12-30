import { Component, type ReactNode } from 'react'

// Error Boundary: si una página falla al cargarse o al pintarse, muestra un aviso en su sitio.
// Sin él, React quita la aplicación entera y la pantalla queda vacía.
// Tiene que ser una clase: React no ofrece getDerivedStateFromError como hook.
class ErrorDeCarga extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false }

  static getDerivedStateFromError() {
    return { fallo: true }
  }

  render() {
    if (!this.state.fallo) return this.props.children

    return (
      <div role="alert">
        <p className="rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo">
          No se pudo cargar esta página. Puede que haya una versión nueva de Nectara o que falle la conexión.
        </p>
        {/* Recargar y no reintentar: lazy() recuerda el fallo y no vuelve a pedir el archivo */}
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 md:min-h-[52px]"
        >
          Recargar la página
        </button>
      </div>
    )
  }
}

export default ErrorDeCarga
