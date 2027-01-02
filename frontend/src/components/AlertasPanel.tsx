import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import type { Alerta, NivelAlerta } from '../tipos'

// Cada nivel con su icono y sus colores. El texto del nivel también va escrito (sr-only),
// para no depender solo del color (WCAG 1.4.1)
const NIVELES = {
  alta: { icono: TriangleAlert, nombre: 'Urgente', clases: 'bg-rojo-claro text-rojo' },
  media: { icono: CircleAlert, nombre: 'Importante', clases: 'bg-miel-claro text-miel-oscuro' },
  baja: { icono: Info, nombre: 'Alerta', clases: 'bg-crema text-gris' },
}

// El nivel se ordena por urgencia, no por orden alfabético
const PESO_NIVEL: Record<NivelAlerta, number> = { alta: 0, media: 1, baja: 2 }

// En el móvil no caben las cuatro: Apiario se oculta y su nombre pasa debajo de la colmena
type CampoOrden = 'apiario' | 'colmena' | 'texto' | 'nivel'
type Orden = { campo: CampoOrden; sentido: 'asc' | 'desc' }

const COLUMNAS: { campo: CampoOrden; titulo: string; clases?: string }[] = [
  { campo: 'apiario', titulo: 'Apiario', clases: 'hidden sm:table-cell' },
  { campo: 'colmena', titulo: 'Colmena' },
  { campo: 'texto', titulo: 'Alerta generada' },
  { campo: 'nivel', titulo: 'Nivel de alerta' },
]

// Copia ordenada (sort cambia el array original y el estado de React no se toca a mano).
// Los vacíos («—») van siempre al final; los empates conservan el orden del servidor (sort es estable)
function ordenar(lista: Alerta[], { campo, sentido }: Orden): Alerta[] {
  const signo = sentido === 'asc' ? 1 : -1
  return [...lista].sort((a, b) => {
    const x = a[campo]
    const y = b[campo]
    if (x == null || y == null) return Number(x == null) - Number(y == null)
    // numeric: S-2 va antes que S-10
    const resultado =
      campo === 'nivel'
        ? PESO_NIVEL[a.nivel] - PESO_NIVEL[b.nivel]
        : x.localeCompare(y, 'es', { numeric: true })
    return resultado * signo
  })
}

// Plegada se ven las primeras; el triángulo del título despliega el resto
const VISIBLES = 5

// Alertas del panel: lo que conviene mirar hoy (GET /api/alertas). Cada alerta lleva a la ficha que toca.
export default function AlertasPanel() {
  const [alertas, setAlertas] = useState<Alerta[] | null>(null) // null = aún no han llegado
  const [error, setError] = useState('')
  const [abierta, setAbierta] = useState(false) // plegada: solo las VISIBLES primeras
  const titulo = useRef<HTMLElement>(null)
  const [orden, setOrden] = useState<Orden | null>(null) // null = el orden del servidor (de más a menos urgente)

  useEffect(() => {
    api
      .get<Alerta[]>('/alertas')
      .then(({ data }) => setAlertas(data))
      .catch(() => setError('No se pudieron cargar las alertas.'))
  }, [])

  if (error) {
    return (
      <p role="alert" className="mt-6 rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo">
        {error}
      </p>
    )
  }

  // Mientras cargan no pintamos nada: las tarjetas de debajo ya enseñan su propio «Cargando…»
  if (!alertas) return null

  // Primer clic en una columna: ascendente; otro clic en la misma: descendente
  function ordenarPor(campo: CampoOrden) {
    setOrden(
      orden?.campo === campo && orden.sentido === 'asc'
        ? { campo, sentido: 'desc' }
        : { campo, sentido: 'asc' },
    )
  }

  // Se ordena antes de recortar: plegada se ven las 5 primeras del orden elegido
  const ordenadas = orden ? ordenar(alertas, orden) : alertas
  const mostradas = abierta ? ordenadas : ordenadas.slice(0, VISIBLES)

  // «Cerrar alertas» del fondo: pliega y devuelve el foco al título, para no perderse al final de la página
  function cerrar() {
    setAbierta(false)
    titulo.current?.focus()
  }

  // Sin alertas no hay nada que desplegar: título normal y «Todo en orden»
  if (alertas.length === 0) {
    return (
      <section aria-labelledby="titulo-alertas" className="mt-6 rounded-xl bg-white p-4 shadow-sm xl:p-6">
        <h2 id="titulo-alertas" className="text-xl">
          Alertas
        </h2>
        <p className="mt-3 flex items-center gap-2 text-verde">
          <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
          Todo en orden: no hay nada pendiente.
        </p>
      </section>
    )
  }

  const cabecera = (
    <h2 id="titulo-alertas" className="inline text-xl">
      Alertas <span className="text-gris">({alertas.length})</span>
    </h2>
  )

  return (
    <section aria-labelledby="titulo-alertas" className="mt-6 rounded-xl bg-white p-4 shadow-sm xl:p-6">
      {alertas.length > VISIBLES ? (
        // Igual que «Colmenas Totales» en FichaApiario: el título es la pestaña que despliega.
        // La tabla va fuera del <details> (cerrado ocultaría todo menos el título): solo hace de interruptor.
        // open + onToggle: React guarda si está abierta, para que «Cerrar alertas» también pueda plegarla
        <details open={abierta} onToggle={(e) => setAbierta(e.currentTarget.open)}>
          {/* Sin flex: conserva el triángulo ▶ nativo */}
          <summary ref={titulo} className="min-h-11 cursor-pointer py-2">
            {cabecera}
          </summary>
        </details>
      ) : (
        // Con 5 o menos no hay nada más que desplegar: título sin triángulo
        <div className="py-2">{cabecera}</div>
      )}

      {/* Mismo patrón que la tabla de Admin: en el móvil se desplaza de lado, también con el teclado.
          relative: lo sr-only (position absolute) se queda dentro y no ensancha la página */}
      <div className="relative mt-3 overflow-x-auto" tabIndex={0} role="region" aria-label="Alertas">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-borde-control">
            <tr>
              {COLUMNAS.map(({ campo, titulo, clases = '' }) => {
                const activa = orden?.campo === campo
                const Flecha = !activa ? ArrowUpDown : orden.sentido === 'asc' ? ArrowUp : ArrowDown
                return (
                  // aria-sort: el lector de pantalla dice por qué columna y en qué sentido está ordenada
                  <th
                    key={campo}
                    scope="col"
                    aria-sort={activa ? (orden.sentido === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={`p-0 ${clases}`}
                  >
                    {/* Un botón (no un th con onClick) para que se pueda ordenar también con el teclado */}
                    <button
                      type="button"
                      onClick={() => ordenarPor(campo)}
                      className="flex min-h-11 w-full items-center gap-1 p-3 text-left hover:text-miel-oscuro"
                    >
                      {titulo}
                      <Flecha aria-hidden="true" className={`size-4 shrink-0 ${activa ? '' : 'text-gris'}`} />
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {mostradas.map((alerta, i) => {
              const nivel = NIVELES[alerta.nivel]
              const Icono = nivel.icono
              return (
                // Dos alertas pueden compartir tipo y enlace, así que la clave incluye la posición
                <tr
                  key={`${alerta.tipo}-${alerta.enlace}-${i}`}
                  className="border-b border-borde last:border-0"
                >
                  {/* Tareas y límites de la cuenta no son de una colmena: llegan a null */}
                  <td className="hidden p-3 sm:table-cell">{alerta.apiario ?? '—'}</td>
                  <td className="p-3 font-bold whitespace-nowrap">
                    {alerta.colmena ?? '—'}
                    {alerta.apiario && (
                      <span className="block font-normal whitespace-normal text-gris sm:hidden">
                        {alerta.apiario}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    {/* El texto es el enlace: lleva a la ficha o la página que toca */}
                    <Link to={alerta.enlace} className="text-pizarra underline hover:text-miel-oscuro">
                      {alerta.texto}
                    </Link>
                  </td>
                  <td className="p-3">
                    {/* El nombre del nivel va escrito para el lector de pantalla y en title al pasar el ratón:
                          no depende solo del color (WCAG 1.4.1) */}
                    <span
                      title={nivel.nombre}
                      className={`flex size-9 items-center justify-center rounded-full ${nivel.clases}`}
                    >
                      <Icono aria-hidden="true" className="size-5" />
                      <span className="sr-only">{nivel.nombre}</span>
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {abierta && (
        <button
          type="button"
          onClick={cerrar}
          className="mt-3 min-h-11 px-3 font-bold text-miel-oscuro underline"
        >
          Cerrar alertas
        </button>
      )}
    </section>
  )
}
