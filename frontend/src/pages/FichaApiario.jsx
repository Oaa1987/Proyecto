import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import api from '../api/client'
import { estadosColmena, tiposColmena } from '../datos/colmenas'
import FormularioColmena from '../components/FormularioColmena'
import FormularioApiario from '../components/FormularioApiario'

// Enlace de vuelta al listado, arriba de la ficha y en la pantalla de error
function VolverAApiarios() {
  return (
    <Link
      to="/apiarios"
      className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-gris hover:text-pizarra"
    >
      <ArrowLeft size={20} aria-hidden="true" />
      Mis apiarios
    </Link>
  )
}

// Ficha de un apiario con sus colmenas (RF-10)
export default function FichaApiario() {
  const { id } = useParams()
  const [apiario, setApiario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [editando, setEditando] = useState(false)

  useEffect(() => {
    api
      .get(`/apiarios/${id}`)
      .then(({ data }) => {
        setApiario(data)
        document.title = `${data.nombre} · Nectara`
      })
      .catch((err) => {
        // El backend responde 404 si no existe o si es de otro usuario
        setError(err.response?.status === 404 ? 'Este apiario no existe.' : 'No se pudo cargar el apiario.')
      })
      .finally(() => setCargando(false))
  }, [id]) // [id]: si cambia la URL, vuelve a pedir el apiario

  // El formulario la llama con la colmena recién guardada: la añadimos sin volver a pedir el apiario
  function anadirColmena(colmena) {
    // Objeto y array nuevos: si solo hiciéramos push, React no vería el cambio y no repintaría
    setApiario({ ...apiario, colmenas: [...apiario.colmenas, colmena] })
  }

  // Mientras carga o si falla, apiario es null: hay que salir antes de leer apiario.nombre
  if (cargando) {
    return <p className="text-gris">Cargando...</p>
  }

  if (error) {
    return (
      <>
        <VolverAApiarios />
        <p className="text-rojo">{error}</p>
      </>
    )
  }

  return (
    <>
      <VolverAApiarios />

      {editando ? (
        <>
          <h1 className="mb-4 text-[28px]">Editar apiario</h1>
          <FormularioApiario
            inicial={{
              nombre: apiario.nombre,
              ubicacion: apiario.ubicacion ?? '',
              latitud: apiario.latitud ?? '',
              longitud: apiario.longitud ?? '',
              descripcion: apiario.descripcion ?? '',
            }}
            textoBoton="Guardar cambios"
            enviar={(datos) => api.put(`/apiarios/${apiario.id}`, datos)}
            onGuardado={(actualizado) => {
              setApiario({ ...apiario, ...actualizado })
              setEditando(false)
            }}
            onCancelar={() => setEditando(false)}
          />
        </>
      ) : (
        <>
          <h1 className="text-[28px]">{apiario.nombre}</h1>
          {apiario.ubicacion && <p className="text-gris">📍 {apiario.ubicacion}</p>}
          {apiario.descripcion && <p className="mt-2">{apiario.descripcion}</p>}
          {/* gap-3 separa los botones; flex-wrap los pone uno debajo del otro si no caben en el móvil */}
          <div className="mt-4 mb-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setEditando(true)}
              className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
            >
              Editar apiario
            </button>
            {/* El formulario queda oculto hasta que se pide, para que la lista se vea entera */}
            <button
              type="button"
              onClick={() => setMostrarFormulario(!mostrarFormulario)}
              aria-expanded={mostrarFormulario}
              className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
            >
              {mostrarFormulario ? 'Cerrar formulario' : 'Añadir colmena'}
            </button>
          </div>

          {mostrarFormulario && <FormularioColmena apiarioId={apiario.id} onCreada={anadirColmena} />}
        </>
      )}

      <h2 className="mt-8 mb-4 text-xl">Colmenas ({apiario.colmenas.length})</h2>

      {apiario.colmenas.length === 0 && <p className="text-gris">Este apiario aún no tiene colmenas.</p>}

      <hr className="my-6 border-gris/30" />

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {apiario.colmenas.map((colmena) => (
          <li key={colmena.id}>
            {/* Toda la tarjeta es un enlace a la ficha de la colmena */}
            <Link
              to={`/colmenas/${colmena.id}`}
              className="block rounded-xl bg-white p-4 shadow-sm hover:ring-2 hover:ring-miel"
            >
              <p className="text-lg font-bold">{colmena.codigo}</p>
              <p className="text-sm text-gris">
                {tiposColmena[colmena.tipo]} · {estadosColmena[colmena.estado]}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
