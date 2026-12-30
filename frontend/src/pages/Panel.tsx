import { useEffect, useState } from 'react'
import { Archive, Hexagon, Plus, Syringe } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { useAuth } from '../context/useAuth'
import TarjetaResumen from '../components/TarjetaResumen'
import AlertasPanel from '../components/AlertasPanel'

// Lo que devuelve GET /resumen (ResumenController)
type Resumen = {
  apiarios: number
  colmenas: number
  activas: number
  tratamientos_en_curso: number
}

// El primer return que se cumple corta la función: nunca salen dos saludos juntos
function saludo() {
  const hora = new Date().getHours()
  if (hora >= 7 && hora < 12) return 'Buenos días'
  if (hora >= 12 && hora < 20) return 'Buenas tardes'
  return 'Buenas noches' // de 20:00 a 6:59
}

// Página de inicio con sesión iniciada (RF-29)
export default function Panel() {
  const { user: conSesion } = useAuth()
  // ! : el Panel solo se pinta dentro de <RutaPrivada>, que ya exige sesión
  const user = conSesion!
  const nombre = user.name.split(' ')[0] // solo el nombre de pila, como en el prototipo
  const [resumen, setResumen] = useState<Resumen | null>(null) // null = aún no ha llegado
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

      {/* role="alert": el lector de pantalla anuncia el fallo en cuanto aparece (WCAG 4.1.3) */}
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo">
          {error}
        </p>
      )}

      {/* Mientras llegan los datos, un aviso en vez de un hueco vacío */}
      {!resumen && !error && (
        <p role="status" className="mt-6 text-gris">
          Cargando el resumen…
        </p>
      )}

      {/* Cuenta nueva: en vez de tres ceros, el primer paso */}
      {resumen?.apiarios === 0 && (
        <section className="mt-6 max-w-xl rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl">Empieza por tu primer apiario</h2>
          <p className="mt-2 text-gris">
            Un apiario es el sitio donde tienes tus colmenas. Cuando lo crees, podrás añadirle colmenas y
            llevar sus revisiones, tratamientos y alimentaciones.
          </p>
          <Link
            to="/apiarios"
            state={{ nuevo: true }}
            className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
          >
            <Plus size={20} aria-hidden="true" />
            Crear mi primer apiario
          </Link>
        </section>
      )}

      {/* Solo pintamos las tarjetas cuando ya hay datos (y algún apiario): antes resumen es null */}
      {resumen && resumen.apiarios > 0 && (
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

          {/* Primero lo que hay que hacer hoy; debajo, las cifras */}
          <AlertasPanel />
        </>
      )}
    </>
  )
}
