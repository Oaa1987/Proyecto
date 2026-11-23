import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import ListaTareas from './ListaTareas'

// Tareas que se ven en el panel; el resto, en la página de MaIA
const EN_EL_PANEL = 5

// Las tareas pendientes más urgentes, para marcarlas sin salir del panel
export default function TareasPanel() {
  const [pendientes, setPendientes] = useState(null) // null mientras llegan
  const [error, setError] = useState('')

  useEffect(() => {
    // En desarrollo React monta dos veces: la respuesta de la primera carga se ignora
    let activo = true
    api
      .get('/tareas')
      .then(({ data }) => activo && setPendientes(data.pendientes))
      .catch((err) => activo && setError(mensajeDeError(err)))
    return () => {
      activo = false
    }
  }, [])

  // Aquí la tarea marcada se queda en su sitio, tachada: el foco no se mueve y se puede desmarcar
  async function marcar(tarea, hecha) {
    const cambiar = (valor) =>
      setPendientes((lista) => lista.map((t) => (t.id === tarea.id ? { ...t, hecha: valor } : t)))
    setError('')
    cambiar(hecha)
    try {
      await api.patch(`/tareas/${tarea.id}`, { hecha })
    } catch (err) {
      setError(mensajeDeError(err))
      cambiar(!hecha)
    }
  }

  const quedan = pendientes?.filter((t) => !t.hecha).length ?? 0

  return (
    <section aria-labelledby="titulo-tareas" className="mt-8 rounded-xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="titulo-tareas" className="text-xl">
          Tareas pendientes{pendientes && ` (${quedan})`}
        </h2>
        <Link to="/asistente-ia" className="font-semibold text-miel-oscuro underline">
          {quedan > EN_EL_PANEL ? `Ver todas (${quedan})` : 'Ir a las tareas de MaIA'}
        </Link>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo">
          {error}
        </p>
      )}

      {pendientes === null && !error && (
        <p role="status" className="mt-3 text-gris">
          Cargando las tareas…
        </p>
      )}

      {pendientes?.length === 0 && (
        <p className="mt-3 text-gris">
          No tienes tareas pendientes. Pide a MaIA que revise tus colmenas, o enciende las tareas automáticas
          de los lunes.
        </p>
      )}

      {pendientes?.length > 0 && (
        <div className="mt-4">
          <ListaTareas tareas={pendientes.slice(0, EN_EL_PANEL)} onMarcar={marcar} />
        </div>
      )}
    </section>
  )
}
