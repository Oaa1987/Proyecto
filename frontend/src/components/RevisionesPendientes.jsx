import { useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatearFecha } from '../datos/revisiones'

// Días desde la última revisión. Sin revisiones cuenta como infinito: sale en los dos plazos
function diasSinRevisar(fecha) {
  if (!fecha) return Infinity
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  // Math.round y no floor: el cambio de hora de octubre/marzo deja días de 23 o 25 h
  return Math.round((hoy - new Date(anio, mes - 1, dia)) / 86_400_000)
}

// Qué se compara al ordenar por cada columna
const columnas = {
  codigo: (colmena) => colmena.codigo,
  apiario: (colmena) => colmena.apiario.nombre,
}

// Cabecera ordenable: un botón dentro del <th> y aria-sort para que el lector anuncie el orden.
// Va fuera de RevisionesPendientes: un componente declarado dentro se crearía de nuevo en cada render
function Cabecera({ columna, orden, onOrdenar, children }) {
  const activa = orden.columna === columna
  let Icono = ArrowUpDown
  if (activa) Icono = orden.ascendente ? ArrowUp : ArrowDown
  return (
    <th
      scope="col"
      aria-sort={activa ? (orden.ascendente ? 'ascending' : 'descending') : 'none'}
      className="pb-2 pr-3 font-semibold"
    >
      <button
        type="button"
        onClick={() => onOrdenar(columna)}
        className="inline-flex min-h-11 items-center gap-1 hover:text-pizarra"
      >
        {children}
        <Icono size={16} aria-hidden="true" />
      </button>
    </th>
  )
}

// Tarjeta del panel con las colmenas sin revisar en más de 15 o más de 30 días (RF-29)
// Props:
//   colmenas → resumen.sin_revisar de /api/resumen (ya vienen solo las de más de 15 días):
//              id, codigo, apiario.nombre y revisiones_max_fecha (null si nunca se revisó)
export default function RevisionesPendientes({ colmenas }) {
  const [plazo, setPlazo] = useState(15) // 15 o 30 días
  const [orden, setOrden] = useState({ columna: 'codigo', ascendente: true })

  // Se calcula en cada render a partir de las props y el estado: no hace falta guardarlo en otro useState
  const visibles = colmenas
    .filter((colmena) => diasSinRevisar(colmena.revisiones_max_fecha) > plazo)
    // toSorted devuelve una copia: sort() cambiaría el array de las props
    .toSorted((a, b) => {
      const valor = columnas[orden.columna]
      // numeric: "C-2" antes que "C-10"
      const resultado = valor(a).localeCompare(valor(b), 'es', { numeric: true })
      return orden.ascendente ? resultado : -resultado
    })

  // Pulsar la columna que ya ordena le da la vuelta; pulsar otra ordena por ella de A a Z
  function ordenarPor(columna) {
    setOrden((actual) => ({
      columna,
      ascendente: actual.columna === columna ? !actual.ascendente : true,
    }))
  }

  return (
    <section className="mt-8 rounded-xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          {/* id para que la tabla se presente con este título (aria-labelledby) */}
          <h2 id="titulo-pendientes" className="text-xl">
            Tareas pendientes
          </h2>
          <p className="mt-1 text-sm text-gris">Colmenas sin ninguna revisión en los últimos {plazo} días.</p>
        </div>

        {/* aria-pressed: el lector de pantalla dice qué plazo está elegido */}
        <div role="group" aria-label="Plazo sin revisar" className="flex rounded-lg bg-crema p-1">
          {[15, 30].map((dias) => (
            <button
              key={dias}
              type="button"
              aria-pressed={plazo === dias}
              onClick={() => setPlazo(dias)}
              className={`min-h-11 rounded-md px-3 text-sm font-semibold ${
                plazo === dias ? 'bg-miel text-pizarra' : 'text-gris hover:text-pizarra'
              }`}
            >
              Más de {dias} días
            </button>
          ))}
        </div>
      </div>

      {visibles.length === 0 ? (
        <p className="mt-4 text-gris">Ninguna colmena lleva más de {plazo} días sin revisar.</p>
      ) : (
        // En móvil la tabla puede no caber: se desplaza ella sola, no la página entera
        <div className="mt-4 overflow-x-auto">
          <table aria-labelledby="titulo-pendientes" className="w-full text-left">
            <thead className="text-sm text-gris">
              <tr>
                <Cabecera columna="codigo" orden={orden} onOrdenar={ordenarPor}>
                  Colmena
                </Cabecera>
                <Cabecera columna="apiario" orden={orden} onOrdenar={ordenarPor}>
                  Apiario
                </Cabecera>
                <th scope="col" className="pb-2 pr-3 font-semibold">
                  Última revisión
                </th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((colmena) => (
                <tr key={colmena.id} className="border-t border-crema">
                  <td className="py-1 pr-3">
                    {/* El enlace lleva el apiario en la misma fila: dos C-01 se distinguen (WCAG 2.4.4) */}
                    <Link
                      to={`/colmenas/${colmena.id}`}
                      className="inline-flex min-h-11 items-center font-bold underline-offset-4 hover:underline"
                    >
                      {colmena.codigo}
                    </Link>
                  </td>
                  <td className="py-1 pr-3">{colmena.apiario.nombre}</td>
                  <td className="py-1 pr-3">
                    {colmena.revisiones_max_fecha ? (
                      formatearFecha(colmena.revisiones_max_fecha)
                    ) : (
                      <span className="text-gris">Nunca revisada</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
