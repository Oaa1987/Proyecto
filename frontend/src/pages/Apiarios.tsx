import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { MapPin, Plus } from 'lucide-react'
import api from '../api/client'
import FormularioApiario from '../components/FormularioApiario'
import Modal from '../components/Modal'
import type { Apiario } from '../tipos'

export default function Apiarios() {
  const navigate = useNavigate()
  const location = useLocation()
  const [apiarios, setApiarios] = useState<Apiario[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  // El Panel llega con state { nuevo: true } para abrir el alta directamente
  const [creando, setCreando] = useState(location.state?.nuevo ?? false)

  // Al abrir la página, pedimos los apiarios del usuario a la API
  useEffect(() => {
    document.title = 'Apiarios · Nectara'
    api
      .get('/apiarios')
      .then(({ data }) => setApiarios(data))
      .catch(() => setError('No se pudieron cargar los apiarios.'))
      .finally(() => setCargando(false))
  }, [])

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-[28px]">Mis apiarios</h1>
        <button
          type="button"
          onClick={() => setCreando(true)}
          className="flex min-h-12 shrink-0 items-center gap-2 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 md:min-h-[52px]"
        >
          <Plus size={20} aria-hidden="true" />
          Nuevo apiario
        </button>
      </div>
      {/* status y alert: el lector de pantalla anuncia la carga y el fallo (WCAG 4.1.3) */}
      {cargando && (
        <p role="status" className="text-gris">
          Cargando…
        </p>
      )}
      {error && (
        <p role="alert" className="font-semibold text-rojo">
          {error}
        </p>
      )}

      {!cargando && !error && apiarios.length === 0 && (
        <p className="text-gris">Aún no tienes apiarios. Pulsa «Nuevo apiario» para crear el primero.</p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {apiarios.map((apiario) => (
          <li key={apiario.id}>
            {/* Toda la tarjeta es el enlace: más fácil de pulsar en el móvil */}
            <Link
              to={`/apiarios/${apiario.id}`}
              className="block h-full rounded-xl bg-white p-4 shadow-sm hover:shadow-md"
            >
              <h2 className="text-lg">{apiario.nombre}</h2>
              {apiario.ubicacion && (
                <p className="flex items-center gap-1 text-sm text-gris">
                  <MapPin size={16} aria-hidden="true" className="shrink-0" />
                  {apiario.ubicacion}
                </p>
              )}
              <p className="mt-2 text-sm font-semibold">
                {apiario.colmenas_count === 1 ? '1 colmena' : `${apiario.colmenas_count} colmenas`}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      {/* Alta en ventana, como las demás fichas; al guardar se abre la ficha del apiario nuevo */}
      {creando && (
        <Modal titulo="Nuevo apiario" onCerrar={() => setCreando(false)}>
          <FormularioApiario
            textoBoton="Guardar apiario"
            enviar={(datos) => api.post('/apiarios', datos)}
            onGuardado={(data) => navigate(`/apiarios/${data.id}`)}
            onCancelar={() => setCreando(false)}
          />
        </Modal>
      )}
    </>
  )
}
