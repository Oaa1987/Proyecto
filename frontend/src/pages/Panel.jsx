import { useEffect, useState } from 'react'
import { Hexagon, Syringe, Archive } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/useAuth'
import TarjetaResumen from '../components/TarjetaResumen'

// El primer return que se cumple corta la función: nunca salen dos saludos juntos
function saludo() {
  const hora = new Date().getHours()
  if (hora >= 7 && hora < 12) return 'Buenos días'
  if (hora >= 12 && hora < 20) return 'Buenas tardes'
  return 'Buenas noches' // de 20:00 a 6:59
}

// Página de inicio con sesión iniciada (RF-29)
export default function Panel() {
  const { user } = useAuth()
  const nombre = user.name.split(' ')[0] // solo el nombre de pila, como en el prototipo
  const [resumen, setResumen] = useState(null) // null = aún no ha llegado
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Panel · Nectara'
    api
      .get('/resumen')
      .then(({ data }) => setResumen(data))
      .catch(() => setError('No se pudo cargar el resumen.'))
  }, [])

  return (
    <>
      <h1 className="text-[28px]">
        {saludo()}, {nombre}
      </h1>
      <p className="mt-2 text-gris">Aquí tienes un pequeño resumen de tu cuenta.</p>

      {error && <p className="mt-4 text-rojo">{error}</p>}

      {/* Solo pintamos las tarjetas cuando ya hay datos: antes resumen es null y resumen.apiarios fallaría */}
      {resumen && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {/* icono={Home} sin < />: pasamos el componente y TarjetaResumen decide cómo pintarlo */}
            <TarjetaResumen icono={Hexagon} valor={resumen.apiarios} texto="Apiarios" />
            <TarjetaResumen
              icono={Archive}
              // El lector de pantalla lee "13 de 16"; la barra solo se ve
              valor={
                <>
                  {resumen.activas}
                  {/* El total, más pequeño y en gris: lo importante son las activas */}
                  <span className="text-lg text-gris">
                    <span aria-hidden="true">/</span>
                    <span className="sr-only"> de </span>
                    {resumen.colmenas}
                  </span>
                </>
              }

              texto="Colmenas activas"
            />
            <TarjetaResumen
              icono={Syringe}
              valor={resumen.tratamientos_en_curso}
              texto="Tratamientos en curso"
            />
          </div>

          {/* Solo sale si hay alguna: sin colmenas pendientes, el panel no muestra una lista vacía */}
          {resumen.sin_revisar.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-1 text-xl">Toca revisar</h2>
              <p className="mb-4 text-sm text-gris">Colmenas sin ninguna revisión en los últimos 30 días.</p>
              <ul className="flex flex-wrap gap-3">
                {resumen.sin_revisar.map((colmena) => (
                  <li key={colmena.id}>
                    <Link
                      to={`/colmenas/${colmena.id}`}
                      className="flex min-h-11 items-center rounded-lg bg-white px-4 font-bold shadow-sm hover:bg-crema"
                    >
                      {colmena.codigo}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  )
}
