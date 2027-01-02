import type { ReactNode } from 'react'
import PieLegal from './PieLegal'
import portada from '../assets/nectara-logo-paisaje.webp'

// Estructura común del inicio de sesión y del registro: portada con el logo y el formulario.
// En el ordenador y en pantallas apaisadas (variante dos-columnas, en index.css) la portada ocupa
// la mitad izquierda; en vertical va arriba, porque la mitad sería tan estrecha que cortaría el logo.
// A dos columnas la página mide lo que la pantalla y, si el formulario es más largo, solo se desplaza
// su mitad: así la barra de desplazamiento no estrecha la página y la portada mide lo mismo en login
// y registro
export default function PantallaAcceso({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col dos-columnas:h-screen dos-columnas:flex-row">
      <img
        src={portada}
        alt="Nectara"
        // Es lo más grande de la pantalla (LCP): que el navegador la pida antes que el resto
        fetchPriority="high"
        // La imagen es cuadrada. Arriba, la proporción fija encuadra siempre el logo sin cortar la
        // colmena; al lado del formulario se ve entera
        className="aspect-[8/5] w-full object-cover object-[center_6%] dos-columnas:aspect-auto dos-columnas:h-full dos-columnas:w-1/2 dos-columnas:object-contain dos-columnas:object-bottom"
      />

      {/* dos-columnas:my-auto centra el formulario; con justify-center, si no cabe, se cortaría su parte de arriba */}
      <div className="flex flex-1 flex-col bg-crema px-4 py-6 md:py-10 md:portrait:px-12 lg:p-12 dos-columnas:overflow-y-auto">
        <div className="mx-auto flex w-full max-w-sm flex-col gap-4 dos-columnas:my-auto">
          {children}
          <PieLegal className="pt-2" />
        </div>
      </div>
    </main>
  )
}
