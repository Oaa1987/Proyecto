import { useEffect, useRef, useState, type SubmitEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { LoaderCircle, Mic, MicOff } from 'lucide-react'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import { useAuth } from '../context/useAuth'
import { estadosGenerales, formatearFecha, nivelesVarroa, temperamentos } from '../datos/revisiones'
import useDictado from './useDictado'
import AvisoNavegador from './AvisoNavegador'
import type { ConPendiente } from './TarjetasHistorial'
import type { ApiarioBreve, ColmenaBreve, Revision } from '../tipos'

/** Lo que propone MaIA (AsistenteIAService::interpretarRevision): una revisión sin guardar y su colmena, si la reconoce */
type Propuesta = Omit<Revision, 'id' | 'colmena'> & { colmena_id: number | null }
/** Las colmenas del desplegable (AsistenteController@revision): el apiario va solo por su nombre */
type ColmenaElegible = ColmenaBreve & { apiario: string }
/** Una revisión del registro: la que se acaba de guardar no tiene el id del apiario, que el enlace no usa */
type Dictada = Omit<ConPendiente<Revision>, 'colmena'> & {
  colmena: ColmenaBreve & { apiario: Pick<ApiarioBreve, 'nombre'> }
}

// Revisiones que se ven en el registro (el backend también manda solo las 20 últimas)
const MAX_REGISTRO = 20
const siNo = (valor: boolean) => (valor ? 'Sí' : 'No')
// Lo que no se ha dicho se ve como una raya
const oRaya = (valor: ReactNode) => valor ?? '—'

// Campos de la ficha de confirmación, en el orden del formulario de revisión
const campos: [string, (r: Propuesta) => ReactNode][] = [
  ['Fecha', (r) => formatearFecha(r.fecha)],
  ['Reina vista', (r) => siNo(r.reina_vista)],
  ['Hay puesta', (r) => siNo(r.hay_puesta)],
  ['Cuadros de cría', (r) => oRaya(r.cuadros_cria)],
  ['Cuadros de miel', (r) => oRaya(r.cuadros_miel)],
  ['Varroa', (r) => oRaya(r.nivel_varroa && nivelesVarroa[r.nivel_varroa])],
  ['Temperamento', (r) => oRaya(r.temperamento && temperamentos[r.temperamento])],
  ['Estado general', (r) => estadosGenerales[r.estado_general]],
  ['Observaciones', (r) => oRaya(r.observaciones)],
]

// Pestaña Revisión de MaIA: se dicta la revisión, MaIA la convierte en datos y el usuario la confirma.
// MaIA nunca guarda: solo propone; se guarda con la misma ruta que el formulario de revisión
export default function RevisionPorVoz() {
  const { refrescarUsuario } = useAuth()
  const [dictado, setDictado] = useState('')
  const [interpretando, setInterpretando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [propuesta, setPropuesta] = useState<Propuesta | null>(null)
  const [colmenas, setColmenas] = useState<ColmenaElegible[]>([])
  const [registro, setRegistro] = useState<Dictada[]>([])
  const tituloPropuesta = useRef<HTMLHeadingElement>(null)
  const cuadroDictado = useRef<HTMLTextAreaElement>(null)
  const hayPropuesta = propuesta !== null

  // Al terminar de dictar no se envía: el foco va al cuadro para revisar o corregir el texto, y se
  // envía con «Enviar a MaIA» (en Consultas sí se envía solo)
  const { disponible, escuchando, dictar } = useDictado({
    alOir: setDictado,
    alTerminar: () => cuadroDictado.current?.focus(),
    alFallar: setError,
  })

  useEffect(() => {
    // Si el registro falla, la pestaña sigue sirviendo para dictar
    api
      .get<Dictada[]>('/revisiones/dictadas')
      .then(({ data }) => setRegistro(data))
      .catch(() => {})
  }, [])

  // Al llegar la ficha, el foco salta a su título: el lector de pantalla la anuncia y en el móvil se ve.
  // Depende de hayPropuesta (no de propuesta) para no robar el foco al cambiar la colmena
  useEffect(() => {
    if (hayPropuesta) tituloPropuesta.current?.focus()
  }, [hayPropuesta])

  function dictarRevision() {
    if (!escuchando) {
      setDictado('')
      setError('')
      setAviso('')
      setPropuesta(null)
    }
    dictar()
  }

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    interpretar(dictado)
  }

  // Recibe el texto en vez de leer el estado: al dictar, setDictado aún no se ha aplicado
  async function interpretar(texto: string) {
    if (interpretando || !texto.trim()) return
    setInterpretando(true)
    setError('')
    setAviso('')
    setPropuesta(null)

    try {
      // Como en Consultas: 30 s, más que los 19 s en los que corta el servidor
      const { data } = await api.post<{ propuesta: Propuesta; colmenas: ColmenaElegible[] }>(
        '/asistente/revision',
        { dictado: texto },
        { timeout: 30000 },
      )
      setPropuesta(data.propuesta)
      setColmenas(data.colmenas)
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setInterpretando(false)
      refrescarUsuario() // el contador de usos de MaIA
    }
  }

  async function guardar(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!propuesta) return
    const { colmena_id: colmenaId, ...datos } = propuesta
    setGuardando(true)
    setError('')

    try {
      const { data } = await api.post<ConPendiente<Revision>>(`/colmenas/${colmenaId}/revisiones`, {
        ...datos,
        dictada: true,
      })
      // La API acaba de aceptarla, así que es una de las colmenas del desplegable
      const colmena = colmenas.find((c) => c.id === colmenaId)!
      // La guardada entra arriba del registro con su colmena, igual que las que manda el servidor
      setRegistro((anteriores) => [
        {
          ...data,
          colmena: { id: colmena.id, codigo: colmena.codigo, apiario: { nombre: colmena.apiario } },
        },
        ...anteriores,
      ])
      setPropuesta(null)
      setDictado('')
      setAviso(
        data.pendiente
          ? `Sin conexión: la revisión de ${colmena.codigo} se enviará al recuperarla.`
          : `Revisión de ${colmena.codigo} guardada.`,
      )
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  function descartar() {
    setPropuesta(null)
    setAviso('Revisión descartada: no se ha guardado nada.')
  }

  return (
    <>
      {/* Leyenda: qué se puede decir (los campos del formulario de revisión). Plegada con <details>
          para que en el móvil el micrófono se vea sin bajar. La fila que se pulsa mide 64 px de alto
          (leading-16), como los botones, para poder abrirla con guantes */}
      <details className="mb-6 max-w-2xl rounded-xl bg-white shadow-sm">
        <summary className="cursor-pointer px-4 text-lg leading-16 font-bold">Qué puedes dictar</summary>
        <ul className="list-disc space-y-1 pr-4 pb-4 pl-9 text-base">
          <li>
            <strong>La colmena</strong>, por su código (y el apiario si hay códigos repetidos). Si MaIA no la
            reconoce, la eliges después.
          </li>
          <li>
            <strong>La fecha</strong>, si no es hoy.
          </li>
          <li>
            <strong>Reina vista</strong> y <strong>hay puesta</strong> (sí o no).
          </li>
          <li>
            <strong>Cuadros de cría</strong> y <strong>cuadros de miel</strong> (de 0 a 30).
          </li>
          <li>
            <strong>Varroa</strong>: sin varroa, baja, media o alta.
          </li>
          <li>
            <strong>Temperamento</strong>: tranquila, normal o agresiva.
          </li>
          <li>
            <strong>Estado general</strong>: bueno, regular o malo.
          </li>
          <li>
            <strong>Observaciones</strong>: lo demás que quieras apuntar.
          </li>
        </ul>
        <p className="pr-4 pb-4 pl-9 text-base text-gris">
          Por ejemplo: «Colmena S-01: reina vista, hay puesta, seis cuadros de cría y tres de miel, varroa
          baja, tranquila. Le falta espacio».
        </p>
      </details>

      <form onSubmit={handleSubmit} className="flex max-w-2xl flex-col gap-4">
        {disponible && (
          <div className="flex flex-col items-center gap-3">
            {/* aria-pressed: el lector de pantalla anuncia si el micrófono está activo */}
            <button
              type="button"
              onClick={dictarRevision}
              disabled={interpretando || guardando}
              aria-pressed={escuchando}
              aria-label={escuchando ? 'Dejar de dictar' : 'Dictar la revisión por voz'}
              title={escuchando ? 'Dejar de dictar' : 'Dictar por voz'}
              className={`flex size-32 items-center justify-center rounded-full hover:brightness-95 disabled:opacity-60 ${
                escuchando ? 'animate-pulse bg-rojo text-white' : 'bg-miel text-pizarra'
              }`}
            >
              {escuchando ? (
                <MicOff className="size-16" aria-hidden="true" />
              ) : (
                <Mic className="size-16" aria-hidden="true" />
              )}
            </button>
            <span className="text-base text-gris" aria-live="polite">
              {escuchando ? 'Escuchando...' : 'Pulsa y dicta la revisión'}
            </span>
          </div>
        )}
        <AvisoNavegador conEscribir={false} />

        {/* Lo dictado se ve y se puede corregir antes de enviarlo; sin micrófono, se escribe aquí */}
        {/* La etiqueta va debajo del cuadro; htmlFor la sigue uniendo a él para el lector de pantalla */}
        <div>
          <textarea
            id="dictado"
            ref={cuadroDictado}
            value={dictado}
            onChange={(e) => setDictado(e.target.value)}
            required
            maxLength={300}
            rows={3}
            className="block w-full rounded-lg border border-borde-control bg-white p-3 text-lg text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra"
          />
          <label htmlFor="dictado" className="mt-1 block text-base font-bold text-gris">
            {disponible ? 'Lo que has dictado (puedes corregirlo):' : 'Escribe la revisión:'}
          </label>
        </div>
        <button
          type="submit"
          disabled={interpretando || escuchando || !dictado.trim()}
          className="flex min-h-16 items-center justify-center gap-2 self-start rounded-lg bg-miel px-6 text-lg font-bold text-pizarra hover:brightness-95 disabled:opacity-60"
        >
          {interpretando && <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />}
          {interpretando ? 'MaIA está leyendo la revisión...' : 'Enviar a MaIA'}
        </button>

        {/* role="alert" hace que el lector de pantalla lea el error en cuanto aparece */}
        <p
          role="alert"
          className={
            error ? 'rounded-lg bg-rojo-claro px-3 py-2 text-base font-semibold text-rojo' : 'sr-only'
          }
        >
          {error}
        </p>
        <p role="status" className={aviso ? 'font-semibold' : 'sr-only'}>
          {aviso}
        </p>
      </form>

      {/* Ficha de confirmación: lo que ha entendido MaIA. Solo se guarda al pulsar Guardar */}
      {propuesta && (
        <form
          onSubmit={guardar}
          className="mt-6 max-w-2xl rounded-xl bg-white p-4 shadow-sm"
          aria-labelledby="propuesta"
        >
          {/* tabIndex -1: recibe el foco desde el código, pero no entra en el recorrido con Tab */}
          <h2 id="propuesta" ref={tituloPropuesta} tabIndex={-1} className="mb-1 text-lg outline-none">
            Revisión entendida por MaIA
          </h2>
          <p className="mb-4 text-base text-gris">
            Generada por IA: compruébala antes de guardarla. Si algo no está bien, descártala y díctala otra
            vez.
          </p>

          <label htmlFor="colmena-dictada" className="block text-base font-bold text-gris">
            Colmena
          </label>
          {colmenas.length === 0 ? (
            <p className="mt-1 mb-4 font-semibold text-rojo">Aún no tienes colmenas: crea una en Apiarios.</p>
          ) : (
            <select
              id="colmena-dictada"
              value={propuesta.colmena_id ?? ''}
              onChange={(e) => setPropuesta({ ...propuesta, colmena_id: Number(e.target.value) || null })}
              required
              className="select-guantes mt-1 mb-4 flex min-h-16 items-center justify-between w-full rounded-lg border border-borde-control bg-white px-3 text-lg text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra"
            >
              <option value="">MaIA no la ha reconocido: elígela</option>
              {colmenas.map((colmena) => (
                <option key={colmena.id} value={colmena.id}>
                  {colmena.codigo} · {colmena.apiario}
                </option>
              ))}
            </select>
          )}

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-lg">
            {campos.map(([nombre, valor]) => (
              <div key={nombre} className="contents">
                <dt className="font-bold text-gris">{nombre}</dt>
                <dd className="wrap-break-word">{valor(propuesta)}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={guardando || colmenas.length === 0}
              className="min-h-16 rounded-lg bg-miel px-6 text-lg font-bold text-pizarra hover:brightness-95 disabled:opacity-60"
            >
              {guardando ? 'Guardando...' : 'Guardar revisión'}
            </button>
            <button
              type="button"
              onClick={descartar}
              disabled={guardando}
              className="min-h-16 rounded-lg border border-pizarra bg-white px-6 text-lg font-bold text-pizarra hover:bg-pizarra/5 disabled:opacity-60"
            >
              Descartar
            </button>
          </div>
        </form>
      )}

      {registro.length > 0 && (
        <section className="mt-10 max-w-2xl">
          <h2 className="mb-4 text-xl">Revisiones dictadas</h2>
          <p className="mb-1 text-base text-gris">
            Se muestran las últimas {MAX_REGISTRO}. Para corregir una, ábrela en la ficha de su colmena.
          </p>
          <ul className="grid gap-3">
            {registro.slice(0, MAX_REGISTRO).map((revision) => (
              <li key={revision.id} className="rounded-xl bg-white p-4 shadow-sm">
                <p className="font-bold">
                  <Link to={`/colmenas/${revision.colmena.id}`} className="text-miel-oscuro underline">
                    {revision.colmena.codigo} · {revision.colmena.apiario.nombre}
                  </Link>{' '}
                  <span className="text-base font-normal text-gris">· {formatearFecha(revision.fecha)}</span>
                </p>
                <p className="mt-1 text-base">
                  Reina vista: {siNo(revision.reina_vista)} · Puesta: {siNo(revision.hay_puesta)}
                  {revision.nivel_varroa && ` · Varroa: ${nivelesVarroa[revision.nivel_varroa]}`} · Estado:{' '}
                  {estadosGenerales[revision.estado_general]}
                </p>
                {revision.observaciones && (
                  <p className="mt-1 text-base text-gris">{revision.observaciones}</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
