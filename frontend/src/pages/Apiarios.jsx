import { useEffect, useState } from 'react'
import api from '../api/client'
import { useAuth } from '../context/useAuth'

export default function Apiarios() {
  const { user, logout } = useAuth()

  const [apiarios, setApiarios] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  // Al abrir la página, pedimos los apiarios del usuario a la API
  useEffect(() => {
    api
      .get('/apiarios')
      .then(({ data }) => setApiarios(data))
      .catch(() => setError('No se pudieron cargar los apiarios.'))
      .finally(() => setCargando(false))
  }, [])

  return (
    <div className="min-h-screen bg-miel-50">
      <header className="bg-white shadow-sm">
        <div className="mx-auto max-w-4xl flex items-center justify-between p-4">
          <span className="text-xl font-bold text-miel-700">🐝 Nectara</span>
          <div className="flex items-center gap-4">
            <span className="text-sm text-stone-600">{user.name}</span>
            <button
              onClick={logout}
              className="rounded-lg border border-stone-300 px-3 py-1 text-sm text-stone-700 hover:bg-stone-100"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl p-4">
        <h1 className="text-2xl font-bold text-stone-800 mb-4">Mis apiarios</h1>

        {cargando && <p className="text-stone-500">Cargando...</p>}
        {error && <p className="text-red-700">{error}</p>}

        {!cargando && !error && apiarios.length === 0 && (
          <p className="text-stone-500">Aún no tienes apiarios.</p>
        )}

        <ul className="grid gap-4 sm:grid-cols-2">
          {apiarios.map((apiario) => (
            <li key={apiario.id} className="bg-white rounded-xl shadow p-4">
              <h2 className="text-lg font-semibold text-miel-800">{apiario.nombre}</h2>
              {apiario.ubicacion && (
                <p className="text-sm text-stone-500">📍 {apiario.ubicacion}</p>
              )}
              {apiario.descripcion && (
                <p className="mt-2 text-stone-700">{apiario.descripcion}</p>
              )}
            </li>
          ))}
        </ul>
      </main>
    </div>
  )
}
