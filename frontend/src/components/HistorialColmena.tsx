import { useState, type ReactNode } from 'react'
import celdas from '../assets/panal-celdas.svg'
import { tiposAlimentacion } from '../datos/alimentaciones'
import { estadosGenerales, formatearFecha } from '../datos/revisiones'
import Campo from './Campo'
import Desplegable from './Desplegable'
import MenuAcciones from './MenuAcciones'
import { TarjetaAlimentacion, TarjetaReina, TarjetaRevision, TarjetaTratamiento } from './TarjetasHistorial'
import type { ConPendiente } from './TarjetasHistorial'
import type { Alimentacion, Colmena, Reina, Revision, Tratamiento } from '../tipos'

// Mismo orden que los panales del historial
const tiposHistorial = {
  todo: 'Todo',
  reina: 'Reinas',
  revision: 'Revisiones',
  tratamiento: 'Tratamientos',
  alimentacion: 'Alimentación',
}
export type TipoHistorial = Exclude<keyof typeof tiposHistorial, 'todo'>

/** Lo que tienen en común los registros de los cuatro panales */
export type Registro = { id: number | string; pendiente?: true }
export type OpcionHistorial = { dato: Registro; texto: string }

// Lo que necesita cada panal para filtrar, ordenar y pintar sus registros.
// Métodos y no propiedades flecha: así un Panal<Reina> vale como Panal<Registro> en la lista de los cuatro
interface Panal<T extends Registro = Registro> {
  tipo: TipoHistorial
  titulo: string
  vacio: string
  datos: T[]
  fecha(dato: T): string
  resumen(dato: T): string
  tarjeta(dato: T): ReactNode
}

// Cada tipo de dato va en su cuadro de panal, como los que se sacan de la colmena al revisarla.
// La barra de arriba sobresale un poco por los lados: son las orejetas por donde se sujeta el cuadro
// menu: el título convertido en botón que despliega corregir y borrar (no lo hay si el panal está vacío)
function CuadroPanal({ titulo, menu, children }: { titulo: string; menu: ReactNode; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-lg font-bold">{menu || titulo}</h3>
      <div className="h-3 rounded-sm bg-[#a8783f] md:h-5" />
      <div
        className="mx-4 min-h-24 border-x-10 border-b-10 border-[#c99a5b] p-3 md:mx-6 md:p-5"
        style={{ backgroundImage: `url("${celdas}")` }}
      >
        {children}
      </div>
    </section>
  )
}

// Historial de una colmena (RF-27): filtros por tipo y fechas y un panal por tipo de dato.
// onFinalizado(tratamiento): un tratamiento en curso se acaba de finalizar.
// onCorregirOBorrar(accion, tipo, opciones): se ha elegido "Corregir" o "Borrar" en el título de un panal;
// opciones son sus registros visibles, [{ dato, texto }]. Los modales los pone la ficha
export default function HistorialColmena({
  colmena,
  onFinalizado,
  onCorregirOBorrar,
}: {
  colmena: Colmena
  onFinalizado: (tratamiento: Tratamiento) => void
  onCorregirOBorrar: (accion: 'corregir' | 'borrar', tipo: TipoHistorial, opciones: OpcionHistorial[]) => void
}) {
  const [filtroTipo, setFiltroTipo] = useState('todo')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')

  // RF-27: un panal por tipo de dato, cada uno de lo más reciente a lo más antiguo.
  // fecha: el campo por el que se filtra y se ordena cada tipo
  const todos: Panal[] = [
    {
      tipo: 'reina',
      titulo: 'Reinas',
      vacio: 'No hay reinas registradas.',
      datos: colmena.reinas ?? [],
      // La API ya manda created_at sin hora ("2026-11-05"), así que se compara tal cual con "Desde" y "Hasta"
      fecha: (dato) => dato.created_at,
      resumen: (dato) => (dato.anio_nacimiento ? `nacida en ${dato.anio_nacimiento}` : 'año desconocido'),
      tarjeta: (dato) => <TarjetaReina key={dato.id} reina={dato} />,
    } satisfies Panal<Reina>,
    {
      tipo: 'revision',
      titulo: 'Revisiones',
      vacio: 'No hay revisiones registradas.',
      datos: colmena.revisiones ?? [],
      fecha: (dato) => dato.fecha,
      resumen: (dato) => `estado ${estadosGenerales[dato.estado_general].toLowerCase()}`,
      tarjeta: (dato) => <TarjetaRevision key={dato.id} revision={dato} />,
    } satisfies Panal<ConPendiente<Revision>>,
    {
      tipo: 'tratamiento',
      titulo: 'Tratamientos',
      vacio: 'No hay tratamientos registrados.',
      datos: colmena.tratamientos ?? [],
      fecha: (dato) => dato.fecha_inicio,
      resumen: (dato) => dato.producto,
      tarjeta: (dato) => <TarjetaTratamiento key={dato.id} tratamiento={dato} onFinalizado={onFinalizado} />,
    } satisfies Panal<ConPendiente<Tratamiento>>,
    {
      tipo: 'alimentacion',
      titulo: 'Alimentación',
      vacio: 'No hay alimentaciones registradas.',
      datos: colmena.alimentaciones ?? [],
      fecha: (dato) => dato.fecha,
      resumen: (dato) => tiposAlimentacion[dato.tipo],
      tarjeta: (dato) => <TarjetaAlimentacion key={dato.id} alimentacion={dato} />,
    } satisfies Panal<ConPendiente<Alimentacion>>,
  ]
  const panales = todos
    .filter((panal) => filtroTipo === 'todo' || panal.tipo === filtroTipo)
    .map((panal) => ({
      ...panal,
      // Las fechas "2026-11-05" se comparan bien como texto, igual que en TarjetaTratamiento
      datos: panal.datos
        .filter((dato) => (!desde || panal.fecha(dato) >= desde) && (!hasta || panal.fecha(dato) <= hasta))
        .toSorted((a, b) => panal.fecha(b).localeCompare(panal.fecha(a))),
    }))
  const hayFiltroDeFechas = Boolean(desde || hasta)

  return (
    <section className="mt-8">
      <h2 className="mb-4 text-xl">Historial</h2>

      {/* Filtros (RF-27): por tipo y por fechas. Un filtro vacío no filtra */}
      <div className="mb-4 grid max-w-3xl gap-4 sm:grid-cols-3">
        <Desplegable
          id="filtro-tipo"
          etiqueta="Mostrar"
          opciones={tiposHistorial}
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
        />
        <Campo
          id="desde"
          etiqueta="Desde"
          type="date"
          value={desde}
          onChange={(e) => setDesde(e.target.value)}
        />
        <Campo
          id="hasta"
          etiqueta="Hasta"
          type="date"
          value={hasta}
          onChange={(e) => setHasta(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-8">
        {panales.map(({ tipo, titulo, vacio, datos, fecha, resumen, tarjeta }) => {
          // Se elige entre lo que se ve en el panal (respeta los filtros de fechas). Lo pendiente de enviar
          // no se puede corregir ni borrar: en el servidor todavía no existe
          const opciones = datos
            .filter((dato) => !dato.pendiente)
            .map((dato) => ({ dato, texto: `${formatearFecha(fecha(dato))} · ${resumen(dato)}` }))
          const titular = `${titulo} (${datos.length})`
          const menu = opciones.length > 0 && (
            <MenuAcciones
              texto={titular}
              claseBoton="-mx-2 flex min-h-11 items-center gap-2 rounded-lg px-2 font-bold text-pizarra hover:bg-pizarra/5 aria-expanded:bg-pizarra/5"
              acciones={[
                { texto: 'Corregir', onClick: () => onCorregirOBorrar('corregir', tipo, opciones) },
                {
                  texto: 'Borrar',
                  peligro: true,
                  onClick: () => onCorregirOBorrar('borrar', tipo, opciones),
                },
              ]}
            />
          )
          return (
            <CuadroPanal key={tipo} titulo={titular} menu={menu}>
              {datos.length === 0 ? (
                <p className="w-fit rounded-lg bg-white/90 px-3 py-2 text-gris">
                  {hayFiltroDeFechas ? 'No hay nada en estas fechas.' : vacio}
                </p>
              ) : (
                // tarjeta(dato) pinta la tarjeta de su tipo; es una función y no un componente para no crearlo en cada render
                <ul className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
                  {datos.map((dato) => tarjeta(dato))}
                </ul>
              )}
            </CuadroPanal>
          )
        })}
      </div>
    </section>
  )
}
