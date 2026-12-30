import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import { formatearFecha, hoy } from '../datos/revisiones'
import { motivosTratamiento } from '../datos/tratamientos'
import { useAuth } from '../context/useAuth'
import Campo from '../components/Campo'
import type { Apiario, ColmenaBreve, Tratamiento } from '../tipos'

// En este registro el backend siempre carga la colmena de cada tratamiento
type FilaRegistro = Tratamiento & { colmena: ColmenaBreve }

// Registro de tratamientos de un apiario por periodo (RF-28): el libro que exige la ley.
// El PDF lo genera el navegador al imprimir ("Guardar como PDF"), sin librerías en el servidor
export default function RegistroTratamientos() {
  const { id } = useParams()
  const { user: conSesion } = useAuth()
  // ! : esta página solo se pinta dentro de <RutaPrivada>, que ya exige sesión
  const user = conSesion!
  const [apiario, setApiario] = useState<Apiario | null>(null)
  const [tratamientos, setTratamientos] = useState<FilaRegistro[] | null>(null) // null = aún no ha llegado
  const [desde, setDesde] = useState(`${hoy().slice(0, 4)}-01-01`) // por defecto, desde el 1 de enero
  const [hasta, setHasta] = useState(hoy())
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get(`/apiarios/${id}`)
      .then(({ data }) => {
        setApiario(data)
        document.title = `Tratamientos de ${data.nombre} · Nectara`
      })
      .catch((err) =>
        setError(err.response?.status === 404 ? 'Este apiario no existe.' : mensajeDeError(err)),
      )
  }, [id])

  // Se vuelve a pedir cada vez que cambia una fecha. params: Axios monta ?desde=...&hasta=...
  useEffect(() => {
    // Si cambian las fechas antes de que llegue la respuesta, esa respuesta ya no vale:
    // así la tabla nunca muestra filas de otro periodo que el de la cabecera
    let vigente = true
    api
      .get(`/apiarios/${id}/tratamientos`, { params: { desde, hasta } })
      .then(({ data }) => {
        if (!vigente) return
        setTratamientos(data)
        setError('')
      })
      .catch((err) => {
        if (!vigente) return
        setTratamientos([]) // con un periodo no válido, nada de filas del periodo anterior
        setError(err.response?.status === 404 ? 'Este apiario no existe.' : mensajeDeError(err))
      })
    return () => {
      vigente = false
    }
  }, [id, desde, hasta])

  // Apiario de otro usuario o inexistente: solo el aviso y el enlace de vuelta, sin cabecera ni tabla
  if (error === 'Este apiario no existe.') {
    return (
      <>
        <Link
          to="/apiarios"
          className="-mx-2 mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-gris hover:bg-pizarra/5 hover:text-pizarra"
        >
          <ArrowLeft size={20} aria-hidden="true" />
          Mis apiarios
        </Link>
        <p role="alert" className="font-semibold text-rojo">
          {error}
        </p>
      </>
    )
  }

  // Hasta tener el apiario no se pinta nada: así la cabecera no cambia de alto y no empuja lo de abajo
  if (!apiario && !error) {
    return null
  }

  return (
    <>
      <Link
        to={`/apiarios/${id}`}
        className="-mx-2 mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-gris hover:bg-pizarra/5 hover:text-pizarra print:hidden"
      >
        <ArrowLeft size={20} aria-hidden="true" />
        {apiario ? apiario.nombre : 'Volver al apiario'}
      </Link>

      <h1 className="mb-1 text-[28px]">Registro de tratamientos</h1>
      {/* Cabecera del documento: identifica el apiario, el titular y el periodo */}
      <p className="mb-6 text-gris">
        {apiario?.nombre} · Titular: {user.name} · Del {desde ? formatearFecha(desde) : 'inicio'} al{' '}
        {hasta ? formatearFecha(hasta) : 'hoy'}
      </p>

      <div className="mb-6 flex flex-wrap items-end gap-4 print:hidden">
        <Campo
          id="desde"
          etiqueta="Desde"
          type="date"
          value={desde}
          onChange={(e) => setDesde(e.target.value)}
        />
        <Campo
          id="hasta"
          etiqueta="Hasta"
          type="date"
          value={hasta}
          onChange={(e) => setHasta(e.target.value)}
        />
        <button
          type="button"
          onClick={() => window.print()}
          className="flex min-h-12 items-center gap-2 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
        >
          <Printer size={20} aria-hidden="true" />
          Imprimir o guardar en PDF
        </button>
      </div>

      <p role="alert" className={error ? 'mb-4 font-semibold text-rojo' : 'sr-only'}>
        {error}
      </p>

      {tratamientos === null ? null : tratamientos.length === 0 ? (
        <p className="text-gris">No hay tratamientos en este periodo.</p>
      ) : (
        // overflow-x-auto: en el móvil la tabla se desplaza de lado sin romper la página.
        // tabIndex + role + aria-label: con el teclado también se puede entrar y moverla con las flechas (WCAG 2.1.1)
        <div
          className="overflow-x-auto rounded-xl bg-white shadow-sm print:shadow-none"
          tabIndex={0}
          role="region"
          aria-label="Tratamientos del periodo"
        >
          <table className="w-full text-left text-sm">
            <thead className="border-b border-borde-control">
              <tr>
                <th scope="col" className="p-3">
                  Colmena
                </th>
                <th scope="col" className="p-3">
                  Producto
                </th>
                <th scope="col" className="p-3">
                  Materia activa
                </th>
                <th scope="col" className="p-3">
                  Motivo
                </th>
                <th scope="col" className="p-3">
                  Dosis
                </th>
                <th scope="col" className="p-3">
                  Inicio
                </th>
                <th scope="col" className="p-3">
                  Fin
                </th>
              </tr>
            </thead>
            <tbody>
              {tratamientos.map((tratamiento) => (
                <tr key={tratamiento.id} className="border-b border-borde last:border-0">
                  <td className="p-3 font-bold">{tratamiento.colmena.codigo}</td>
                  <td className="p-3">{tratamiento.producto}</td>
                  <td className="p-3">{tratamiento.materia_activa ?? '—'}</td>
                  <td className="p-3">{motivosTratamiento[tratamiento.motivo]}</td>
                  <td className="p-3">{tratamiento.dosis ?? '—'}</td>
                  <td className="p-3">{formatearFecha(tratamiento.fecha_inicio)}</td>
                  <td className="p-3">
                    {tratamiento.fecha_fin ? formatearFecha(tratamiento.fecha_fin) : 'En curso'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
