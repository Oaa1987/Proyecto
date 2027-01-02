import { NavLink } from 'react-router-dom'

const enlaces = [
  { ruta: '/aviso-legal', texto: 'Aviso legal' },
  { ruta: '/privacidad', texto: 'Privacidad' },
  { ruta: '/cookies', texto: 'Cookies' },
]

// Enlaces a las páginas legales, presentes en todas las pantallas (LSSI-CE y RGPD).
// NavLink marca la página actual con aria-current="page"
export default function PieLegal({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Información legal" className={`text-center text-[13px] text-gris ${className}`}>
      {enlaces.map((enlace, i) => (
        <span key={enlace.ruta}>
          {i > 0 && ' · '}
          <NavLink
            to={enlace.ruta}
            className="font-semibold underline aria-[current=page]:text-pizarra aria-[current=page]:no-underline"
          >
            {enlace.texto}
          </NavLink>
        </span>
      ))}
    </nav>
  )
}
