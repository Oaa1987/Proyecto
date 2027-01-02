import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

// Tarjeta del panel con una cifra (RF-29): apiarios, colmenas activas del total y tratamientos en curso
// Props:
//   icono  → componente de lucide-react (ej. Home), se pasa sin < />
//   valor  → el número que llega de /api/resumen (o «13/16» ya maquetado)
//   texto  → lo que significa el número (ej. "Apiarios")
// Tamaño normal hasta 1279 px (tres tarjetas de ~190-230 px) y más grande desde xl (1280 px), donde cabe
export default function TarjetaResumen({
  icono: Icono,
  valor,
  texto,
}: {
  icono: LucideIcon
  valor: ReactNode
  texto: string
}) {
  // "icono: Icono" renombra la prop: React exige mayúscula para pintar un componente como <Icono />

  return (
    <div className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm xl:p-6">
      {/* Círculo de color miel con el icono dentro */}
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-miel/20 text-pizarra xl:h-16 xl:w-16">
        {/* Decorativo: el lector de pantalla ya lee el texto de al lado.
            size={} es un número fijo: con className el icono también cambia de tamaño por pantalla */}
        <Icono aria-hidden="true" className="size-6 xl:size-8" />
      </div>

      <div>
        <p className="text-3xl font-bold xl:text-4xl">{valor}</p>
        <p className="text-sm text-gris xl:text-base">{texto}</p>
      </div>
    </div>
  )
}
