import { useEffect, useRef, useState } from 'react'

// Dictado por voz del propio navegador (Web Speech API). Chrome y Edge lo tienen; Firefox no,
// y en ese caso no se muestra el botón del micrófono
const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition
// Silencio que da por terminado el dictado. Más corto corta a quien duda; más largo hace esperar
const PAUSA_MS = 2500

const mensajesError = {
  'not-allowed': 'Permite el uso del micrófono en el navegador para dictar.',
  'service-not-allowed': 'Este navegador no permite el dictado por voz. Prueba con Chrome o Edge.',
  'audio-capture': 'No se encuentra ningún micrófono. Comprueba que está conectado.',
  'no-speech': 'No se ha oído nada. Pulsa el micrófono y habla cerca de él.',
  // Chrome y Edge envían el audio a su servicio de voz: sin él (o en navegadores como Brave) falla
  network: 'El dictado necesita conexión con el servicio de voz del navegador. Prueba con Chrome o Edge.',
}

// Hook del micrófono que comparten las pestañas Consultas y Revisión de MaIA.
// alOir(texto): lo dicho hasta ahora, para verlo mientras se habla; alTerminar(texto): al acabar sin error;
// alFallar(mensaje): el motivo, ya en castellano
export default function useDictado({ alOir, alTerminar, alFallar }) {
  const [escuchando, setEscuchando] = useState(false)
  const reconocimiento = useRef(null)

  // Al salir de la página, apaga el micrófono si se había quedado escuchando
  useEffect(() => () => reconocimiento.current?.abort(), [])

  // Pulsar una vez empieza a escuchar; pulsar otra vez termina (y llama a alTerminar)
  function dictar() {
    if (escuchando) {
      reconocimiento.current.stop()
      return
    }

    const rec = new Reconocimiento()
    rec.lang = 'es-ES'
    // Modo continuo: Chrome no corta en la primera pausa. Cortamos nosotros tras PAUSA_MS de silencio,
    // así una duda o un titubeo a mitad de frase no envía el dictado incompleto
    rec.continuous = true
    rec.interimResults = true // resultados provisionales: el texto se ve mientras hablas
    let dictado = ''
    let cancelado = false
    let silencio

    rec.onresult = (e) => {
      // e.results trae todo lo dicho desde que se pulsó el micrófono
      dictado = Array.from(e.results, (resultado) => resultado[0].transcript.trim()).join(' ')
      alOir(dictado)
      // Cada vez que se oye algo, la cuenta atrás vuelve a empezar
      clearTimeout(silencio)
      silencio = setTimeout(() => rec.stop(), PAUSA_MS)
    }
    rec.onerror = (e) => {
      // Con error o al salir de la página ("aborted") no se envía nada
      cancelado = true
      if (e.error !== 'aborted') {
        alFallar(mensajesError[e.error] ?? `No se ha podido dictar (${e.error}).`)
      }
    }
    // Termina tras el silencio o al pulsar otra vez el micrófono
    rec.onend = () => {
      clearTimeout(silencio)
      setEscuchando(false)
      if (!cancelado && dictado) {
        alTerminar(dictado)
      }
    }

    reconocimiento.current = rec
    rec.start()
    setEscuchando(true)
  }

  return { disponible: Boolean(Reconocimiento), escuchando, dictar }
}
