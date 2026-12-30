import { TriangleAlert } from 'lucide-react'

// userAgentData.brands da el navegador real (Brave y Opera dicen «Chrome» en el userAgent, aquí no);
// Firefox y Safari no tienen userAgentData, así que también ven el aviso
// TypeScript aún no trae userAgentData (no está en todos los navegadores): se declara lo que se usa
const { userAgentData } = navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }
const marcas = userAgentData?.brands?.map((b) => b.brand) ?? []
const esChromeOEdge = marcas.includes('Google Chrome') || marcas.includes('Microsoft Edge')

// Alerta de MaIA (Consultas y Revisión): el dictado por voz solo está probado en Chrome y Edge.
// conEscribir: en Consultas se puede escribir la pregunta; Revisión es para dictar, no se ofrece
export default function AvisoNavegador({ conEscribir = true }: { conEscribir?: boolean }) {
  if (esChromeOEdge) {
    return null
  }

  return (
    <div className="flex items-start gap-2 rounded-lg bg-miel-claro px-3 py-2 text-base text-miel-oscuro">
      <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p>
        El dictado por voz solo funciona en Chrome y Edge. En este navegador, revisa en su configuración si
        permite el dictado y el micrófono{conEscribir ? ', o escribe el texto' : ''}.
      </p>
    </div>
  )
}
