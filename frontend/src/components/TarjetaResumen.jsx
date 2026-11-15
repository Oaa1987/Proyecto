// Tarjeta del panel con una cifra (RF-29): apiarios, colmenas activas del total y tratamientos en curso
// Props:
//   icono  → componente de lucide-react (ej. Home), se pasa sin < />
//   valor  → el número que llega de /api/resumen
//   texto  → lo que significa el número (ej. "Apiarios")
export default function TarjetaResumen({ icono: Icono, valor, texto }) {
  // "icono: Icono" renombra la prop: React exige mayúscula para pintar un componente como <Icono />

  return (
    <div className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm">
      {/* Círculo de color miel con el icono dentro */}
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-miel/20 text-pizarra">
        {/* Decorativo: el lector de pantalla ya lee el texto de al lado */}
        <Icono size={24} aria-hidden="true" />
      </div>

      <div>
        <p className="text-3xl font-bold">{valor}</p>
        <p className="text-sm text-gris">{texto}</p>
      </div>
    </div>
  )
}
