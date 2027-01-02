import { useEffect, useState } from 'react'
import api from '../api/client'
import type { MovimientoMaterial } from '../tipos'

const motivos: Record<MovimientoMaterial['motivo'], string> = {
  alta: 'Alta',
  ajuste: 'Ajuste',
  envasado: 'Envasado',
  edicion: 'Corrección',
}

const fecha = (valor: string) =>
  new Date(valor).toLocaleString('es-ES', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

// Últimos 50 cambios de cantidad de un material, del más reciente al más antiguo
export default function HistorialMaterial({ materialId }: { materialId: number }) {
  const [movimientos, setMovimientos] = useState<MovimientoMaterial[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<MovimientoMaterial[]>(`/materiales/${materialId}/movimientos`)
      .then(({ data }) => setMovimientos(data))
      .catch(() => setError('No se pudo cargar el historial.'))
  }, [materialId])

  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo">
        {error}
      </p>
    )
  }
  if (!movimientos) {
    return <p>Cargando…</p>
  }
  if (movimientos.length === 0) {
    return <p>Aún no hay cambios anotados. Se apuntan desde ahora, cada vez que cambie la cantidad.</p>
  }

  return (
    <ol className="divide-y divide-pizarra/15">
      {movimientos.map(({ id, cambio, cantidad_final, motivo, fecha: cuando }) => (
        <li key={id} className="flex items-baseline justify-between gap-4 py-2">
          <span>
            <span className="font-bold">{motivos[motivo]}</span>
            <span className="block text-sm text-pizarra/80">{fecha(cuando)}</span>
          </span>
          <span className="text-right tabular-nums">
            <span className={cambio < 0 ? 'font-bold text-rojo' : 'font-bold'}>
              {cambio > 0 ? `+${cambio}` : cambio}
            </span>
            <span className="block text-sm text-pizarra/80">quedan {cantidad_final}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}
