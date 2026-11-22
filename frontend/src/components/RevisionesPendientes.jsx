import { useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatearFecha } from '../datos/revisiones'

// Días desde la última revisión. Sin revisiones cuenta como infinito: sale en rojo, como las de más de 30
function diasSinRevisar(fecha) {
  if (!fecha) return Infinity
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  // Math.round y no floor: el cambio de hora de octubre/marzo deja días de 23 o 25 h
  return Math.round((hoy - new Date(anio, mes - 1, dia)) / 86_400_000)
}

// Fecha de la última revisión en una píldora del prototipo (docs/prototipo, .estado.aviso y .estado.alerta):
// amarillo entre 15 y 30 días, rojo más de 30 (o nunca revisada). Al pasar el ratón, o al llegar con
// el tabulador, un aviso muestra los días sin revisar
function PildoraRevision({ fecha }) {
  const dias = diasSinRevisar(fecha)
  const urgente = dias > 30
  const explicacion = fecha ? `${dias} días sin revisar` : 'Sin ninguna revisión'

  return (
    // relative: el aviso y el texto oculto se colocan respecto a la píldora. Sin él se colocarían
    // respecto a la página entera y las filas de abajo la alargarían (scroll por fuera del <main>).
    // tabIndex={0}: con teclado también se llega a la píldora y se ve el aviso (WCAG 1.4.13)
    <span
      tabIndex={0}
      // Escape cierra el aviso: quita el foco de la píldora
      onKeyDown={(e) => e.key === 'Escape' && e.currentTarget.blur()}
      className={`group relative inline-block rounded-full whitespace-nowrap px-2.5 py-0.5 text-[13px] font-bold ${
        urgente ? 'bg-rojo-claro text-rojo' : 'bg-miel-claro text-miel-oscuro'
      }`}
    >
      {fecha ? formatearFecha(fecha) : 'Nunca revisada'}
      {/* El color no basta para todos (WCAG 1.4.1): el lector de pantalla oye la explicación */}
      <span className="sr-only"> ({explicacion})</span>
      {/* aria-hidden: lo mismo que el texto oculto, solo para la vista; no se lee dos veces.
          right-0: crece hacia la izquierda, así no se sale de la tabla por la derecha en el móvil */}
      <span
        aria-hidden="true"
        className="absolute right-0 bottom-full z-10 mb-1 hidden rounded-md bg-pizarra px-2 py-1 text-xs font-semibold whitespace-nowrap text-crema group-hover:block group-focus:block"
      >
        {explicacion}
      </span>
    </span>
  )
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
        className="-mx-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 hover:bg-pizarra/5 hover:text-pizarra"
      >
        {children}
        <Icono size={16} aria-hidden="true" />
      </button>
    </th>
  )
}

// Tarjeta del panel con las colmenas que llevan más de 15 días sin revisar (RF-29);
// el color de la última revisión distingue las de más de 30
// Props:
//   colmenas → resumen.sin_revisar de /api/resumen (ya vienen solo las de más de 15 días):
//              id, codigo, apiario.nombre y revisiones_max_fecha (null si nunca se revisó)
export default function RevisionesPendientes({ colmenas }) {
  const [orden, setOrden] = useState({ columna: 'codigo', ascendente: true })
  const [porPagina, setPorPagina] = useState(10)
  const [pagina, setPagina] = useState(1)

  // Se calcula en cada render a partir de las props y el estado: no hace falta guardarlo en otro useState.
  // toSorted devuelve una copia: sort() cambiaría el array de las props
  const visibles = colmenas.toSorted((a, b) => {
    const valor = columnas[orden.columna]
    // numeric: "C-2" antes que "C-10"
    const resultado = valor(a).localeCompare(valor(b), 'es', { numeric: true })
    return orden.ascendente ? resultado : -resultado
  })

  // Paginación: siempre al menos una página, y nunca más allá de la última (si la lista encoge)
  const paginas = Math.max(1, Math.ceil(visibles.length / porPagina))
  const paginaActual = Math.min(pagina, paginas)
  const enPagina = visibles.slice((paginaActual - 1) * porPagina, paginaActual * porPagina)

  // Pulsar la columna que ya ordena le da la vuelta; pulsar otra ordena por ella de A a Z.
  // Al cambiar el orden o el tamaño de página se vuelve a la primera
  function ordenarPor(columna) {
    setOrden((actual) => ({
      columna,
      ascendente: actual.columna === columna ? !actual.ascendente : true,
    }))
    setPagina(1)
  }

  return (
    <section className="mt-8 rounded-xl bg-white p-4 shadow-sm">
      {/* id para que la tabla se presente con este título (aria-labelledby) */}
      <h2 id="titulo-pendientes" className="text-xl">
        Tareas pendientes
      </h2>
      <p className="mt-1 text-sm text-gris">Colmenas que merecen tu atención.</p>

      {/* Sin mensaje de lista vacía: Panel.jsx solo pinta esta tarjeta si hay alguna colmena.
          En móvil la tabla puede no caber: se desplaza ella sola, no la página entera */}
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
            {enPagina.map((colmena) => (
              <tr key={colmena.id} className="border-t border-crema">
                <td className="py-1 pr-3">
                  {/* El enlace lleva el apiario en la misma fila: dos C-01 se distinguen (WCAG 2.4.4) */}
                  <Link
                    to={`/colmenas/${colmena.id}`}
                    className="-mx-2 inline-flex min-h-11 items-center rounded-lg px-2 font-bold hover:bg-pizarra/5"
                  >
                    {colmena.codigo}
                  </Link>
                </td>
                <td className="py-1 pr-3">{colmena.apiario.nombre}</td>
                <td className="py-1 pr-3">
                  <PildoraRevision fecha={colmena.revisiones_max_fecha} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pie de la ficha: cuántas filas por página y paso de página */}
      {visibles.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-crema pt-4 text-sm">
          <label className="flex items-center gap-2 text-gris">
            Mostrar
            <select
              value={porPagina}
              onChange={(e) => {
                setPorPagina(Number(e.target.value)) // el value de un <select> siempre llega como texto
                setPagina(1)
              }}
              className="min-h-8 rounded-lg border border-borde-control bg-white px-2 text-pizarra focus:border-miel focus:ring-2 focus:ring-pizarra focus:outline-none"
            >
              {[5, 10, 25].map((cantidad) => (
                <option key={cantidad} value={cantidad}>
                  {cantidad}
                </option>
              ))}
            </select>
            por página
          </label>

          {/* Solo si hay más de una página: con una, los botones no harían nada */}
          {paginas > 1 && (
            <nav aria-label="Páginas de tareas pendientes" className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPagina(paginaActual - 1)}
                disabled={paginaActual === 1}
                className="min-h-11 rounded-lg px-3 font-semibold hover:bg-pizarra/5 disabled:text-gris disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Anterior
              </button>
              {/* aria-live: al cambiar de página, el lector de pantalla anuncia en cuál está */}
              <span aria-live="polite" className="text-gris">
                Página {paginaActual} de {paginas}
              </span>
              <button
                type="button"
                onClick={() => setPagina(paginaActual + 1)}
                disabled={paginaActual === paginas}
                className="min-h-11 rounded-lg px-3 font-semibold hover:bg-pizarra/5 disabled:text-gris disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Siguiente
              </button>
            </nav>
          )}
        </div>
      )}
    </section>
  )
}
