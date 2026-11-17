import { Link, NavLink, Outlet } from 'react-router-dom'
import { CircleUser, Hexagon, House, LogOut, Sparkles } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import icono from '../assets/nectara-icono.webp'
import PieLegal from './PieLegal'
// La versión sale de package.json: al subirla allí, el pie se actualiza solo
import { version } from '../../package.json'

// Secciones del menú: para añadir una nueva basta con otra línea (y su ruta en App.jsx)
const secciones = [
  { ruta: '/', texto: 'Panel', Icono: House },
  { ruta: '/apiarios', texto: 'Apiarios', Icono: Hexagon },
  { ruta: '/asistente-ia', texto: 'Asistente', Icono: Sparkles },
  { ruta: '/perfil', texto: 'Perfil', Icono: CircleUser },
]

// Estructura de las páginas con sesión iniciada: cabecera, menú y, en <Outlet />, la página
// de la ruta actual. En móvil el menú va abajo, al alcance del pulgar; desde 768 px, a la izquierda
export default function EstructuraApp() {
  const { user, logout } = useAuth()

  return (
    // Alto fijo de pantalla: la cabecera y el menú no se mueven y solo hace scroll el <main>,
    // así la barra de scroll nunca invade la cabecera
    <div className="flex h-dvh flex-col print:h-auto">
      {/* Permite a quien usa teclado saltarse el menú (WCAG 2.4.1) */}
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:rounded-lg focus:bg-miel focus:px-4 focus:py-2 focus:font-bold"
      >
        Saltar al contenido
      </a>

      <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-3 bg-pizarra px-4 text-crema print:hidden">
        <Link
          to="/"
          aria-label="nectara: ir al panel"
          className="flex min-h-11 shrink-0 items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-miel"
        >
          <img src={icono} alt="" width="29" height="32" />
          <span className="font-titulo text-[22px] font-semibold">nectara</span>
        </Link>

        {/* Solo en móvil: desde tablet el nombre y "Salir" van en la barra lateral */}
        <div className="flex min-w-0 items-center gap-3 md:hidden">
          {/* truncate: un nombre largo se corta con puntos suspensivos y no empuja el botón */}
          <span className="truncate">{user.name}</span>
          <button
            type="button"
            onClick={logout}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 font-semibold hover:bg-white/10"
          >
            <LogOut size={20} aria-hidden="true" />
            Salir
          </button>
        </div>
      </header>

      {/* El menú va antes que el contenido en el HTML; flex-col-reverse lo coloca abajo en móvil.
          Ocupa su propio espacio, así el contenido y su barra de scroll terminan donde empieza él */}
      <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row">
        <nav
          aria-label="Principal"
          className="shrink-0 border-t border-borde bg-white md:flex md:w-24 md:flex-col md:border-t-0 md:border-r lg:w-56 print:hidden"
        >
          <ul className="grid grid-cols-4 md:flex md:flex-col md:gap-2 md:p-3">
            {secciones.map(({ ruta, texto, Icono }) => (
              <li key={ruta}>
                {/* end solo en "Panel" (/): si no, se marcaría en todas las rutas, que empiezan por /.
                    Las demás siguen marcadas en sus subpáginas (/apiarios/3 marca "Apiarios") */}
                <NavLink
                  to={ruta}
                  end={ruta === '/'}
                  className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg text-sm text-gris hover:bg-pizarra/5 aria-[current=page]:font-bold aria-[current=page]:text-pizarra md:min-h-[52px] lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-base"
                >
                  {({ isActive }) => (
                    <>
                      <span className={`rounded-full px-3 py-1 ${isActive ? 'bg-miel' : ''}`}>
                        <Icono size={22} aria-hidden="true" />
                      </span>
                      {texto}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
          {/* Enlaces legales (LSSI-CE): desde tablet, al fondo de la barra lateral (mt-auto los empuja
              abajo, y con ellos la cuenta). En móvil van en el pie de la página.
              Desde lg, menos hueco con la cuenta (lg:pb-1 aquí y lg:pt-1 abajo): quedan más abajo */}
          <PieLegal className="mt-auto hidden p-3 md:block lg:pb-1" />
          {/* Desde tablet, la cuenta va lo último de la barra lateral, debajo de los enlaces legales;
              en móvil sigue en la cabecera. En tablet (barra de 96 px) el nombre va encima de "Salir";
              desde lg, los dos en la misma fila */}
          <div className="hidden flex-col gap-1 p-3 md:flex lg:flex-row lg:items-center lg:justify-between lg:gap-2 lg:pt-1">
            {/* title: si el nombre se corta, al pasar el ratón se ve entero.
                min-w-0: sin él, un hijo de flex no encoge y truncate no llega a cortar */}
            <span
              title={user.name}
              className="min-w-0 truncate text-center text-sm text-gris lg:pl-3 lg:text-left"
            >
              {user.name}
            </span>
            {/* shrink-0: lo que se corta es el nombre, nunca el botón */}
            <button
              type="button"
              onClick={logout}
              className="flex min-h-[52px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg text-sm font-semibold text-gris hover:bg-pizarra/5 hover:text-pizarra lg:min-h-11 lg:flex-row lg:gap-2 lg:px-3"
            >
              <LogOut size={22} aria-hidden="true" />
              Salir
            </button>
          </div>
        </nav>

        {/* min-w-0: sin él, una tabla ancha estira esta columna y toda la página hace scroll lateral */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* scrollbar-gutter: el hueco de la barra siempre reservado, para que el contenido no salte */}
          <main
            id="contenido"
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto px-4 py-6 outline-none [scrollbar-gutter:stable] md:p-8 print:overflow-visible print:p-0"
          >
            {/* min-h-full + flex-1: el pie móvil queda al fondo y no salta cuando llegan los datos */}
            <div className="flex min-h-full flex-col">
              <div className="flex-1">
                <Outlet />
              </div>
              {/* En móvil no hay barra lateral: enlaces legales y versión van al final de la página */}
              <footer className="mt-10 flex flex-col gap-4 md:hidden">
                <PieLegal />
                <hr className="border-borde" />
                <p className="text-center text-[13px] text-black">Nectara · v{version}</p>
              </footer>
            </div>
          </main>
          {/* Desde tablet, fuera del scroll, pegado al fondo y con una línea que lo separa del contenido.
              overflow-hidden + scrollbar-gutter: reserva el mismo hueco de barra de scroll que el <main>,
              así la línea termina justo donde termina el contenido */}
          <footer className="hidden shrink-0 overflow-hidden px-8 [scrollbar-gutter:stable] md:block print:hidden">
            <hr className="border-borde" />
            <p className="py-3 text-right text-[13px] text-black">Nectara · v{version}</p>
          </footer>
        </div>
      </div>
    </div>
  )
}
