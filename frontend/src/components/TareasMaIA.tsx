import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { ListChecks, LoaderCircle } from 'lucide-react'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import { useAuth } from '../context/useAuth'
import ListaTareas from './ListaTareas'
import type { Tarea } from '../tipos'

/** Lo que devuelve GET /tareas (TareaController@index) */
type ListasTareas = { pendientes: Tarea[]; hechas: Tarea[]; automaticas: boolean }
type Grupo = { nombre: string; tareas: Tarea[] }

// Segundos que se puede deshacer un borrado antes de que llegue al servidor
const PLAZO_DESHACER_MS = 6000

// Agrupa las pendientes por apiario. Llegan ya ordenadas del servidor, así que basta con respetar
// el orden. Map y no grupos seguidos: una tarea que vuelve de "Hechas" se añade al final de la lista
// y debe caer en el grupo de su apiario. Las generales (sin colmena), en el último grupo
// Por id y no por nombre: dos apiarios pueden llamarse igual
function porApiario(tareas: Tarea[]): [number | null, Grupo][] {
  const grupos = new Map<number | null, Grupo>()
  for (const tarea of tareas) {
    const apiario = tarea.colmena?.apiario ?? null
    const id = apiario?.id ?? null
    if (!grupos.has(id)) grupos.set(id, { nombre: apiario?.nombre ?? 'Sin colmena', tareas: [] })
    grupos.get(id)!.tareas.push(tarea)
  }
  const generales = grupos.get(null)
  grupos.delete(null)
  return generales ? [...grupos, [null, generales]] : [...grupos]
}

// Tareas que propone MaIA a partir de las colmenas del apicultor. Se guardan, y cada una
// se marca como hecha con su casilla o se borra si no interesa
export default function TareasMaIA() {
  const { refrescarUsuario } = useAuth()
  const [tareas, setTareas] = useState<ListasTareas | null>(null) // null mientras llegan
  const [peticion, setPeticion] = useState('')
  const [generando, setGenerando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [borrada, setBorrada] = useState<Tarea | null>(null) // la tarea recién borrada, mientras se puede deshacer
  const borrado = useRef<{ tarea: Tarea; temporizador: ReturnType<typeof setTimeout> } | null>(null) // del borrado que aún no se ha enviado
  // Al marcar o borrar, la tarea cambia de lista o desaparece y el foco se perdería:
  // aquí se apunta el id del elemento que debe recibirlo cuando se pinte
  const enfocar = useRef<string | null>(null)

  useEffect(() => {
    const elemento = enfocar.current && document.getElementById(enfocar.current)
    if (elemento) {
      elemento.focus()
      enfocar.current = null
    }
  }, [tareas, borrada])

  // vigente: si la respuesta llega cuando ya no hace falta, no pisa lo que se ha marcado mientras tanto
  function cargar(vigente = () => true) {
    return api
      .get<ListasTareas>('/tareas')
      .then(({ data }) => vigente() && setTareas(data))
      .catch((err) => vigente() && setError(mensajeDeError(err)))
  }

  useEffect(() => {
    // En desarrollo React monta dos veces: la respuesta de la primera carga se ignora
    let activo = true
    cargar(() => activo)
    return () => {
      activo = false
      // Si se sale de la página con un borrado pendiente, se envía ya
      enviarBorrado()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar y desmontar
  }, [])

  async function pedir(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (generando) return
    enviarBorrado()
    setGenerando(true)
    setError('')
    setAviso('')

    try {
      // La IA puede tardar más que los 10 s generales de client.js: a esta petición le damos 30 s
      // (el servidor corta a los 19 s y así llega su mensaje de error antes que el del navegador)
      const { data } = await api.post<Tarea[]>('/tareas/generar', { peticion }, { timeout: 30000 })
      setAviso(
        data.length === 0
          ? 'MaIA no ha encontrado nada pendiente en tus colmenas.'
          : data.length === 1
            ? 'MaIA ha añadido 1 tarea.'
            : `MaIA ha añadido ${data.length} tareas.`,
      )
      setPeticion('')
      // Se vuelve a pedir la lista: así las nuevas quedan en su sitio según la fecha
      await cargar()
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setGenerando(false)
      refrescarUsuario() // el contador de usos de MaIA
    }
  }

  // La casilla cambia al momento; si el servidor falla, se recarga la lista tal como está guardada
  async function marcar(tarea: Tarea, hecha: boolean) {
    enviarBorrado()
    setError('')
    // La casilla salta a la otra lista: el foco va con ella
    enfocar.current = `tarea-${tarea.id}`
    // ...actual conserva automaticas: sin él, el interruptor perdería su valor
    setTareas((actual) => {
      if (!actual) return actual
      const { pendientes, hechas } = actual
      const sin = (lista: Tarea[]) => lista.filter((t) => t.id !== tarea.id)
      const cambiada = { ...tarea, hecha }
      return hecha
        ? { ...actual, pendientes: sin(pendientes), hechas: [cambiada, ...sin(hechas)] }
        : { ...actual, pendientes: [...sin(pendientes), cambiada], hechas: sin(hechas) }
    })

    try {
      await api.patch(`/tareas/${tarea.id}`, { hecha })
    } catch (err) {
      setError(mensajeDeError(err))
      cargar()
    }
  }

  // El interruptor cambia al momento; si el servidor falla, vuelve a como estaba
  async function cambiarAutomaticas(activas: boolean) {
    setError('')
    setTareas((actual) => actual && { ...actual, automaticas: activas })
    try {
      await api.put('/tareas/automaticas', { activas })
    } catch (err) {
      setError(mensajeDeError(err))
      setTareas((actual) => actual && { ...actual, automaticas: !activas })
    }
  }

  // Borrar quita la tarea al momento y deja unos segundos para deshacerlo; después se envía al servidor
  function borrar(tarea: Tarea, vecinaId?: number) {
    enviarBorrado() // si había otro esperando, ese ya no se deshace
    setError('')
    setAviso('')
    // El foco pasa a la tarea de al lado; si no queda ninguna, al cuadro de la petición
    enfocar.current = vecinaId ? `tarea-${vecinaId}` : 'peticion'
    setTareas(
      (actual) =>
        actual && {
          ...actual,
          pendientes: actual.pendientes.filter((t) => t.id !== tarea.id),
          hechas: actual.hechas.filter((t) => t.id !== tarea.id),
        },
    )
    setBorrada(tarea)
    borrado.current = { tarea, temporizador: setTimeout(enviarBorrado, PLAZO_DESHACER_MS) }
  }

  function enviarBorrado() {
    if (!borrado.current) return
    const { tarea, temporizador } = borrado.current
    clearTimeout(temporizador)
    borrado.current = null
    setBorrada(null)
    api.delete(`/tareas/${tarea.id}`).catch((err) => {
      setError(mensajeDeError(err))
      cargar()
    })
  }

  function deshacer() {
    if (!borrado.current) return
    clearTimeout(borrado.current.temporizador)
    enfocar.current = `tarea-${borrado.current.tarea.id}`
    borrado.current = null
    setBorrada(null)
    // No se llegó a borrar en el servidor: al recargar vuelve a su sitio
    cargar()
  }

  // Mientras el foco está en el aviso no corre el plazo, para que dé tiempo a pulsar "Deshacer"
  function pausarPlazo() {
    if (borrado.current) clearTimeout(borrado.current.temporizador)
  }

  function reanudarPlazo() {
    if (borrado.current) borrado.current.temporizador = setTimeout(enviarBorrado, PLAZO_DESHACER_MS)
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={pedir} className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
        <label htmlFor="peticion" className="block text-sm font-bold text-gris">
          ¿Qué necesitas? <span className="font-normal">(opcional)</span>
        </label>
        <textarea
          id="peticion"
          value={peticion}
          onChange={(e) => setPeticion(e.target.value)}
          maxLength={300}
          rows={2}
          placeholder="Por ejemplo: ¿qué tengo que hacer esta semana? o prepara la invernada"
          className="block w-full rounded-lg border border-borde-control bg-white p-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra"
        />
        <button
          type="submit"
          disabled={generando}
          className="flex min-h-12 items-center justify-center gap-2 self-start rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 disabled:opacity-60"
        >
          {generando ? (
            <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />
          ) : (
            <ListChecks size={20} aria-hidden="true" />
          )}
          {generando ? 'MaIA está preparando las tareas...' : 'Pedir tareas a MaIA'}
        </button>
      </form>

      {tareas !== null && (
        <div className="flex items-start gap-3 rounded-xl bg-white p-4 shadow-sm">
          {/* switch="" lo pinta como interruptor donde el navegador lo admite (Safari); en los demás es una
              casilla normal. shortcut: sin el polyfill input-switch-polyfill, que sería una dependencia nueva.
              Va en un spread porque los tipos de React aún no conocen switch */}
          <input
            id="tareas-automaticas"
            type="checkbox"
            {...{ switch: '' }}
            checked={tareas.automaticas}
            onChange={(e) => cambiarAutomaticas(e.target.checked)}
            aria-describedby="tareas-automaticas-ayuda"
            className="mt-0.5 size-6 shrink-0"
          />
          <div>
            <label htmlFor="tareas-automaticas" className="block font-bold">
              Crear tareas automáticamente cada lunes a las 7:00
            </label>
            <p id="tareas-automaticas-ayuda" className="text-sm text-gris">
              MaIA revisará tus colmenas y añadirá las tareas de la semana sin que se las pidas. Para eso
              recibe los datos de tus colmenas cada lunes. Puedes apagarlo cuando quieras.
            </p>
          </div>
        </div>
      )}

      {/* role="alert" para los errores; aria-live para el aviso de cuántas tareas se han añadido */}
      <p
        role="alert"
        className={error ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'}
      >
        {error}
      </p>
      <div
        aria-live="polite"
        onFocus={pausarPlazo}
        onBlur={reanudarPlazo}
        className={aviso || borrada ? 'flex flex-wrap items-center gap-3 font-semibold' : 'sr-only'}
      >
        {borrada ? (
          <>
            <span>Tarea borrada: {borrada.titulo}</span>
            <button
              type="button"
              onClick={deshacer}
              className="min-h-11 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5"
            >
              Deshacer
            </button>
          </>
        ) : (
          aviso
        )}
      </div>

      {tareas === null ? null : (
        <div className="hoja-libreta">
          <section>
            <h2 className="mb-3 text-xl">Pendientes ({tareas.pendientes.length})</h2>
            {tareas.pendientes.length === 0 ? (
              <p className="text-gris">No tienes tareas pendientes. Pide a MaIA que revise tus colmenas.</p>
            ) : (
              porApiario(tareas.pendientes).map(([id, grupo]) => (
                <div key={id ?? 'generales'} className="mb-5 last:mb-0">
                  <h3 className="mb-2 text-lg">{grupo.nombre}</h3>
                  <ListaTareas tareas={grupo.tareas} onMarcar={marcar} onBorrar={borrar} />
                </div>
              ))
            )}
          </section>

          {tareas.hechas.length > 0 && (
            <section>
              <h2 className="mb-1 text-xl">Hechas</h2>
              <p className="mb-3 text-sm text-gris">Se muestran las últimas 10.</p>
              <ListaTareas tareas={tareas.hechas} onMarcar={marcar} onBorrar={borrar} />
            </section>
          )}
        </div>
      )}
    </div>
  )
}
