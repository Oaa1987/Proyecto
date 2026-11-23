import PieLegal from './PieLegal'
import portada from '../assets/nectara-logo-paisaje.webp'

// Estructura común del inicio de sesión y del registro: portada con el logo y el formulario.
// Desde 1024 px (tablet en horizontal y ordenador) la portada ocupa la mitad izquierda;
// en vertical la mitad sería tan estrecha que cortaría el logo. En ese diseño la página mide
// lo que la pantalla y, si el formulario es más largo, solo se desplaza su mitad: así la
// barra de desplazamiento no estrecha la página y la portada mide lo mismo en login y registro
export default function PantallaAcceso({ children }) {
  return (
    <main className="flex min-h-screen flex-col lg:h-screen lg:flex-row">
      <img
        src={portada}
        alt="Nectara"
        // Es lo más grande de la pantalla (LCP): que el navegador la pida antes que el resto
        fetchPriority="high"
        // La imagen es cuadrada. En vertical, la proporción fija encuadra siempre el logo sin cortar la
        // colmena; en el móvil en horizontal no cabe y se oculta; desde 1024 px se ve entera
        className="aspect-[8/5] w-full object-cover object-[center_6%] max-lg:landscape:hidden lg:aspect-auto lg:h-full lg:w-1/2 lg:object-contain lg:object-bottom"
      />

      {/* lg:my-auto centra el formulario; con justify-center, si no cabe, se cortaría su parte de arriba */}
      <div className="flex flex-1 flex-col bg-crema px-4 py-6 md:px-12 md:py-10 lg:overflow-y-auto lg:p-12">
        <div className="mx-auto flex w-full max-w-sm flex-col gap-4 lg:my-auto">
          {children}
          <PieLegal className="pt-2" />
        </div>
      </div>
    </main>
  )
}
