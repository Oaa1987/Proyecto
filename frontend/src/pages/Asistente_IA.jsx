import { useEffect, useRef, useState } from 'react'
import { CornerDownLeft, LoaderCircle, Mic, MicOff, Trash2 } from 'lucide-react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import TareasMaIA from '../components/TareasMaIA'
import { useAuth } from '../context/useAuth'

// Dictado por voz del propio navegador (Web Speech API). Chrome y Edge lo tienen; Firefox no,
// y en ese caso no se muestra el botón del micrófono
const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition
// Silencio que da por terminada la pregunta dictada. Más corto corta a quien duda; más largo hace esperar
const PAUSA_MS = 2500
// Consultas anteriores que se ven como mucho (el backend también manda solo las 10 últimas)
const MAX_ANTERIORES = 10
// Segundos que se puede deshacer un borrado antes de que llegue al servidor (como en TareasMaIA)
const PLAZO_DESHACER_MS = 6000
// Estilos para el Markdown de las respuestas: los [&_x] dan estilo a las etiquetas que genera
const claseMarkdown =
  'space-y-3 [&_h3]:text-lg [&_h3]:font-bold [&_ol]:list-decimal [&_ol]:pl-5 [&_table]:block [&_table]:overflow-x-auto [&_table]:text-sm [&_td]:border [&_td]:border-borde-control [&_td]:p-2 [&_th]:border [&_th]:border-borde-control [&_th]:p-2 [&_th]:text-left [&_ul]:list-disc [&_ul]:pl-5'
// Respuesta en rojo cuando MaIA se niega porque no es de apicultura (la frase fija la pide el prompt)
const claseRespuesta = (texto) =>
  texto.includes('solo puedo ayudarte con dudas de apicultura') ? `${claseMarkdown} font-semibold text-rojo` : claseMarkdown
// Pestañas de la página: las tareas primero, porque es lo que se usa a diario
const pestanas = [
  { id: 'tareas', texto: 'Tareas' },
  { id: 'preguntar', texto: 'Preguntar' },
]

// Página de MaIA con dos pestañas: las tareas que propone a partir de tus colmenas y las preguntas de apicultura
export default function AsistenteIA() {
  const [activa, setActiva] = useState('tareas')
  const { user } = useAuth()

  useEffect(() => {
    document.title = 'Asistente IA · Nectara'
  }, [])

  // Patrón ARIA de pestañas: solo la activa entra con el tabulador y las flechas cambian de pestaña.
  // shortcut: hecho a mano y no con focusgroup, que solo tiene Chrome; con más pestañas, valorar su polyfill
  function teclaEnPestanas(e) {
    const actual = pestanas.findIndex((p) => p.id === activa)
    const destino = { ArrowRight: actual + 1, ArrowLeft: actual - 1, Home: 0, End: pestanas.length - 1 }[e.key]
    if (destino === undefined) return
    e.preventDefault()
    const nueva = pestanas[(destino + pestanas.length) % pestanas.length]
    setActiva(nueva.id)
    document.getElementById(`pestana-${nueva.id}`).focus()
  }

  return (
    <>
      <h1 className="mb-2 text-[28px]">MaIA, tu asistente de IA</h1>
      {/* Reglamento europeo de IA (art. 50): hay que avisar de que se habla con una IA */}
      <p className="mb-4 text-gris">
        Pide a MaIA tus tareas o pregúntale sobre apicultura. Lo que propone lo genera una inteligencia
        artificial y es orientativo. Para hacerlo, MaIA recibe los datos de tus apiarios y colmenas, pero nunca
        tu nombre, tu email ni la ubicación de tus apiarios.
      </p>

      {/* Contador de la cuenta gratis (null en premium). role="status": el lector anuncia cuando baja */}
      {user.usos_ia_restantes != null && (
        <p
          role="status"
          className={`mb-4 max-w-xl rounded-lg px-3 py-2 font-semibold ${user.usos_ia_restantes === 0 ? 'bg-rojo-claro text-rojo' : 'bg-white shadow-sm'}`}
        >
          {user.usos_ia_restantes === 0
            ? 'Has usado tus 10 consultas de prueba de MaIA. Para seguir, pide al administrador que pase tu cuenta a premium.'
            : `Te quedan ${user.usos_ia_restantes} de 10 usos de MaIA (cada pregunta o petición de tareas gasta uno).`}
        </p>
      )}

      <div role="tablist" aria-label="MaIA" onKeyDown={teclaEnPestanas} className="mb-6 flex border-b border-borde">
        {pestanas.map((pestana) => (
          <button
            key={pestana.id}
            id={`pestana-${pestana.id}`}
            type="button"
            role="tab"
            aria-selected={activa === pestana.id}
            tabIndex={activa === pestana.id ? 0 : -1}
            onClick={() => setActiva(pestana.id)}
            // La pestaña activa se marca con una raya debajo (no solo con color) que no ocupa sitio
            className="relative min-h-12 px-5 font-bold text-gris hover:text-pizarra aria-selected:text-pizarra after:absolute after:inset-x-0 after:-bottom-px after:border-b-4 after:border-transparent aria-selected:after:border-miel"
          >
            {pestana.texto}
          </button>
        ))}
      </div>

      {/* Las dos se quedan montadas y solo se ocultan: al cambiar de pestaña no se pierde lo escrito */}
      <div role="tabpanel" aria-labelledby="pestana-tareas" hidden={activa !== 'tareas'}>
        <TareasMaIA />
      </div>
      <div role="tabpanel" aria-labelledby="pestana-preguntar" hidden={activa !== 'preguntar'}>
        <Preguntar />
      </div>
    </>
  )
}

// Preguntas de apicultura al asistente (RF-30). La pregunta va a nuestra API, que es quien llama
// a la IA: la clave del servicio nunca llega al navegador
function Preguntar() {
  const { refrescarUsuario } = useAuth()
  const [pregunta, setPregunta] = useState('')
  const [respuesta, setRespuesta] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [escuchando, setEscuchando] = useState(false)
  const [historial, setHistorial] = useState([])
  const [borrada, setBorrada] = useState(null) // la consulta recién borrada, mientras se puede deshacer
  const reconocimiento = useRef(null)
  const borrado = useRef(null) // { consulta, posicion, temporizador } del borrado que aún no se ha enviado
  // Al borrar, la consulta desaparece y el foco se perdería: aquí se apunta el id que debe recibirlo
  const enfocar = useRef(null)

  useEffect(() => {
    const elemento = enfocar.current && document.getElementById(enfocar.current)
    if (elemento) {
      elemento.focus()
      enfocar.current = null
    }
  }, [historial, borrada])

  function cargarHistorial() {
    // RF-32: las consultas anteriores. Si fallan, la página sigue sirviendo para preguntar
    return api
      .get('/asistente')
      .then(({ data }) => setHistorial(data))
      .catch(() => {})
  }

  // Borrar quita la consulta al momento y deja unos segundos para deshacerlo; después se envía al servidor
  function borrar(consulta, vecinaId) {
    enviarBorrado() // si había otro esperando, ese ya no se deshace
    setError('')
    // El foco pasa a la consulta de al lado; si no queda ninguna, al cuadro de la pregunta
    enfocar.current = vecinaId ? `consulta-${vecinaId}` : 'pregunta'
    const posicion = historial.findIndex((c) => c.id === consulta.id)
    setHistorial((actual) => actual.filter((c) => c.id !== consulta.id))
    setBorrada(consulta)
    borrado.current = { consulta, posicion, temporizador: setTimeout(enviarBorrado, PLAZO_DESHACER_MS) }
  }

  function enviarBorrado() {
    if (!borrado.current) return
    const { consulta, temporizador } = borrado.current
    clearTimeout(temporizador)
    borrado.current = null
    setBorrada(null)
    api.delete(`/asistente/${consulta.id}`).catch((err) => {
      setError(mensajeDeError(err))
      cargarHistorial()
    })
  }

  function deshacer() {
    const { consulta, posicion, temporizador } = borrado.current
    clearTimeout(temporizador)
    enfocar.current = `consulta-${consulta.id}`
    borrado.current = null
    setBorrada(null)
    // No se llegó a borrar en el servidor: vuelve a su sitio
    setHistorial((actual) => actual.toSpliced(posicion, 0, consulta))
  }

  // Mientras el foco está en el aviso no corre el plazo, para que dé tiempo a pulsar "Deshacer"
  function pausarPlazo() {
    if (borrado.current) clearTimeout(borrado.current.temporizador)
  }

  function reanudarPlazo() {
    if (borrado.current) borrado.current.temporizador = setTimeout(enviarBorrado, PLAZO_DESHACER_MS)
  }

  useEffect(() => {
    cargarHistorial()
    return () => {
      // Al salir de la página, apaga el micrófono si se había quedado escuchando
      reconocimiento.current?.abort()
      // y envía ya el borrado que estuviera esperando
      enviarBorrado()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar y desmontar
  }, [])

  function dictar() {
    if (escuchando) {
      reconocimiento.current.stop()
      return
    }

    const rec = new Reconocimiento()
    rec.lang = 'es-ES'
    // Modo continuo: Chrome no corta en la primera pausa. Cortamos nosotros tras PAUSA_MS de silencio,
    // así una duda o un titubeo a mitad de frase no envía la pregunta incompleta
    rec.continuous = true
    rec.interimResults = true // resultados provisionales: el texto se ve mientras hablas
    // Cada dictado empieza con el cuadro vacío: no se mezcla con un intento anterior (p. ej. si falló la IA)
    setPregunta('')
    let dictado = ''
    let cancelado = false
    let silencio

    rec.onresult = (e) => {
      // e.results trae todo lo dicho desde que se pulsó el micrófono
      dictado = Array.from(e.results, (resultado) => resultado[0].transcript.trim()).join(' ')
      setPregunta(dictado)
      // Cada vez que se oye algo, la cuenta atrás vuelve a empezar
      clearTimeout(silencio)
      silencio = setTimeout(() => rec.stop(), PAUSA_MS)
    }
    // Antes solo se avisaba del permiso: con cualquier otro fallo el botón volvía sin decir nada
    rec.onerror = (e) => {
      const mensajes = {
        'not-allowed': 'Permite el uso del micrófono en el navegador para dictar la pregunta.',
        'service-not-allowed': 'Este navegador no permite el dictado por voz. Prueba con Chrome o Edge.',
        'audio-capture': 'No se encuentra ningún micrófono. Comprueba que está conectado.',
        'no-speech': 'No se ha oído nada. Pulsa el micrófono y habla cerca de él.',
        // Chrome y Edge envían el audio a su servicio de voz: sin él (o en navegadores como Brave) falla
        network:
          'El dictado necesita conexión con el servicio de voz del navegador. Prueba con Chrome o Edge.',
      }
      // Con error o al salir de la página ("aborted") no se envía nada
      cancelado = true
      if (e.error !== 'aborted') {
        setError(mensajes[e.error] ?? `No se ha podido dictar la pregunta (${e.error}).`)
      }
    }
    // Termina tras el silencio o al pulsar otra vez el micrófono: entonces se envía lo dictado
    rec.onend = () => {
      clearTimeout(silencio)
      setEscuchando(false)
      if (!cancelado && dictado) {
        enviar(dictado)
      }
    }

    setError('')
    reconocimiento.current = rec
    rec.start()
    setEscuchando(true)
  }

  // Enter envía la pregunta; Mayúsculas + Enter hace un salto de línea
  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      e.currentTarget.form.requestSubmit()
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    enviar(pregunta)
  }

  // Recibe el texto en vez de leer el estado: al dictar, setPregunta aún no se ha aplicado
  async function enviar(texto) {
    if (cargando || !texto.trim()) return
    enviarBorrado() // la nueva consulta entra arriba: el borrado pendiente ya no se deshace
    setCargando(true)
    setError('')
    setRespuesta('')

    try {
      // La IA puede tardar más que los 10 s generales de client.js: a esta petición le damos 100 s
      // (el servidor corta a los 95 s y así llega su mensaje de error antes que el del navegador)
      const { data } = await api.post('/asistente', { pregunta: texto }, { timeout: 100000 })
      setRespuesta(data.respuesta)
      // La nueva va la primera, con el id que le da el servidor (hace falta para poder borrarla)
      // y created_at de ahora para mostrar su fecha como las demás.
      // Forma con función: el historial puede haber cambiado desde que se pulsó el micrófono
      setHistorial((anteriores) => [
        { id: data.id, pregunta: texto, respuesta: data.respuesta, created_at: new Date().toISOString() },
        ...anteriores,
      ])
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setCargando(false)
      refrescarUsuario() // el contador de usos de MaIA
    }
  }

  // Mientras se ve una respuesta, esa es la primera del historial: no la repetimos abajo.
  // Como mucho 10: cada pregunta nueva se añade arriba y la más antigua deja de verse
  const anteriores = (respuesta ? historial.slice(1) : historial).slice(0, MAX_ANTERIORES)

  return (
    <>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="pregunta" className="block text-sm font-bold text-gris">
            Tu pregunta:
          </label>
          {/* relative: el botón de enviar se coloca dentro del textarea, en la esquina inferior derecha */}
          <div className="relative mt-1">
            <textarea
              id="pregunta"
              value={pregunta}
              onChange={(e) => setPregunta(e.target.value)}
              onKeyDown={handleKeyDown}
              required
              maxLength={1000}
              rows={4}
              placeholder="Por ejemplo: ¿cuándo conviene tratar contra la varroa?"
              className="block w-full rounded-lg border border-borde-control bg-white p-3 pr-16 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra"
            />
            <button
              type="submit"
              disabled={cargando || !pregunta.trim()}
              aria-label={cargando ? 'Enviando la pregunta' : 'Enviar pregunta'}
              title="Enviar (Enter)"
              className="absolute right-2 bottom-2 flex size-11 items-center justify-center rounded-lg bg-miel text-pizarra hover:brightness-95 disabled:opacity-60"
            >
              {cargando ? (
                <LoaderCircle size={22} className="animate-spin" aria-hidden="true" />
              ) : (
                <CornerDownLeft size={22} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* role="alert" hace que el lector de pantalla lea el error en cuanto aparece */}
        <p
          role="alert"
          className={error ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'}
        >
          {error}
        </p>

        {Reconocimiento && (
          <div className="flex flex-col items-center gap-3 lg:flex-row">
            {/* aria-pressed: el lector de pantalla anuncia si el micrófono está activo */}
            <button
              type="button"
              onClick={dictar}
              disabled={cargando}
              aria-pressed={escuchando}
              aria-label={escuchando ? 'Dejar de dictar' : 'Dictar la pregunta por voz'}
              title={escuchando ? 'Dejar de dictar' : 'Dictar por voz'}
              className={`flex size-32 items-center justify-center rounded-full hover:brightness-95 disabled:opacity-60 lg:size-14 ${
                escuchando ? 'animate-pulse bg-rojo text-white' : 'bg-miel text-pizarra'
              }`}
            >
              {escuchando ? (
                <MicOff className="size-16 lg:size-[26px]" aria-hidden="true" />
              ) : (
                <Mic className="size-16 lg:size-[26px]" aria-hidden="true" />
              )}
            </button>
            <span className="text-sm text-gris" aria-live="polite">
              {escuchando ? 'Escuchando...' : 'Pulsa para preguntar con la voz'}
            </span>
          </div>
        )}
      </form>

      {/* aria-live: el lector de pantalla lee la respuesta cuando llega */}
      <div aria-live="polite" className="mt-6">
        {respuesta && (
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <p className="mb-2 text-sm font-bold text-gris">Respuesta generada por IA</p>
            <div className={claseRespuesta(respuesta)}>
              <Markdown remarkPlugins={[remarkGfm]}>{respuesta}</Markdown>
            </div>
          </div>
        )}
      </div>

      {/* Aviso del borrado con su botón de deshacer, como en las tareas de MaIA */}
      <div
        aria-live="polite"
        onFocus={pausarPlazo}
        onBlur={reanudarPlazo}
        className={borrada ? 'mt-6 flex flex-wrap items-center gap-3 font-semibold' : 'sr-only'}
      >
        {borrada && (
          <>
            <span>Consulta borrada: {borrada.pregunta}</span>
            <button
              type="button"
              onClick={deshacer}
              className="min-h-11 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5"
            >
              Deshacer
            </button>
          </>
        )}
      </div>

      {anteriores.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-xl">Consultas anteriores</h2>
          <p className="mb-1 text-sm text-gris">Se muestran las últimas 10 consultas.</p>
          <ul className="grid gap-3">
            {anteriores.map((consulta, i) => (
              <li key={consulta.id} className="flex items-start gap-2 rounded-xl bg-white p-4 shadow-sm">
                {/* <details>: cerrada solo se ve la pregunta; al pulsarla se despliega la respuesta */}
                <details className="min-w-0 flex-1">
                  <summary id={`consulta-${consulta.id}`} className="cursor-pointer font-bold">
                    {consulta.pregunta}{' '}
                    <span className="text-sm font-normal text-gris">
                      ·{' '}
                      {new Date(consulta.created_at).toLocaleDateString('es-ES', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                  </summary>
                  <div className={`mt-3 ${claseRespuesta(consulta.respuesta)}`}>
                    <Markdown remarkPlugins={[remarkGfm]}>{consulta.respuesta}</Markdown>
                  </div>
                </details>
                {/* Fuera del <summary>: pulsar la papelera no abre ni cierra la consulta */}
                <button
                  type="button"
                  onClick={() => borrar(consulta, (anteriores[i + 1] ?? anteriores[i - 1])?.id)}
                  aria-label={`Borrar la consulta: ${consulta.pregunta}`}
                  title="Borrar"
                  className="-my-2 flex size-11 shrink-0 items-center justify-center rounded-lg text-gris hover:bg-pizarra/5 hover:text-rojo"
                >
                  <Trash2 size={20} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
