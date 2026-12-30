import { useState, type CSSProperties } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import { CircleUser, Hexagon, House, LogOut, ShieldCheck, Sparkles, Warehouse } from 'lucide-react'
import { usePendientes } from '../api/usePendientes'
import { useAuth } from '../context/useAuth'
import icono from '../assets/nectara-icono.webp'
import fondoApiarios from '../assets/fondo-apiarios.svg'
import fondoPanel from '../assets/fondo-panel.svg'
import fondoAsistente from '../assets/fondo-asistente.svg'
import fondoPerfil from '../assets/fondo-perfil.svg'
import fondoFichaApiario from '../assets/fondo-ficha-apiario.svg'
import fondoFichaColmena from '../assets/fondo-ficha-colmena.svg'
import AvisoEmail from './AvisoEmail'
import AvisoSinConexion from './AvisoSinConexion'
import Modal from './Modal'
import PieLegal from './PieLegal'
// La versión sale de package.json: al subirla allí, el pie se actualiza solo
import { version } from '../../package.json'

// Secciones del menú: para añadir una nueva basta con otra línea (y su ruta en App.jsx)
const secciones = [
  { ruta: '/', texto: 'Panel', Icono: House },
  { ruta: '/apiarios', texto: 'Apiarios', Icono: Hexagon },
  { ruta: '/base', texto: 'Base', Icono: Warehouse },
  { ruta: '/asistente-ia', texto: 'Asistente', Icono: Sparkles },
  { ruta: '/perfil', texto: 'Perfil', Icono: CircleUser },
]
// El administrador solo ve su zona y su perfil. Ocultar o enseñar enlaces es comodidad:
// quien protege los datos es la API (403 a quien no es admin)
const seccionesAdmin = [
  { ruta: '/admin', texto: 'Admin', Icono: ShieldCheck },
  { ruta: '/perfil', texto: 'Perfil', Icono: CircleUser },
]

// Paisaje de fondo de cada página, al pie del contenido. Para otra página, otra línea
const fondos: Record<string, string> = {
  '/': fondoPanel,
  '/apiarios': fondoApiarios,
  '/base': fondoApiarios,
  '/asistente-ia': fondoAsistente,
  '/perfil': fondoPerfil,
}
// Páginas cuyo fondo no se pone en el móvil: el dibujo caería encima del texto
const sinFondoEnMovil = ['/asistente-ia']

// Estructura de las páginas con sesión iniciada: cabecera, menú y, en <Outlet />, la página
// de la ruta actual. En móvil el menú va abajo, al alcance del pulgar; desde 768 px, a la izquierda
export default function EstructuraApp() {
  const { user: conSesion, logout } = useAuth()
  // ! : esta estructura solo se pinta dentro de <RutaPrivada>, que ya exige sesión
  const user = conSesion!
  const { pathname } = useLocation()
  const pendientes = usePendientes(user.id)
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const esAdmin = user.rol === 'admin'

  // La cuenta admin es para administrar, no para llevar colmenas: fuera de su zona y su perfil
  // (panel, apiarios, colmenas, MaIA...) va a /admin. Las páginas legales no pasan por aquí
  if (esAdmin && !seccionesAdmin.some(({ ruta }) => ruta === pathname)) {
    // Al entrar en / (tras el login o con el logo) no hay nada que explicar; en otra página, sí
    const aviso =
      pathname === '/'
        ? undefined
        : 'La cuenta de administrador es para administrar: no puede gestionar apiarios, colmenas ni usar MaIA.'
    return <Navigate to="/admin" replace state={{ aviso }} />
  }
  // La ficha de un apiario (/apiarios/3) lleva un prado que ocupa toda la zona: sus colmenas se posan en él.
  // La de una colmena (/colmenas/5), el mismo cielo sin el campo: abajo va el cuadro de panal
  const esFichaApiario = /^\/apiarios\/\d+$/.test(pathname)
  const esFichaColmena = /^\/colmenas\/\d+$/.test(pathname)
  const fondo = esFichaApiario ? fondoFichaApiario : esFichaColmena ? fondoFichaColmena : fondos[pathname]
  const fondoEnMovil = fondo && !sinFondoEnMovil.includes(pathname)
  // Las fichas cubren todo, recortando lo que sobre: en pantallas grandes se anclan arriba para que el recorte
  // caiga abajo y no en el sol. Los paisajes de las demás páginas van al pie, a todo lo ancho
  const tamanoFondo =
    esFichaApiario || esFichaColmena
      ? 'bg-cover bg-bottom lg:bg-top'
      : 'bg-[length:max(100%,1100px)_auto] bg-right-bottom md:bg-[length:max(100%,900px)_auto]'

  // Con algo sin enviar, se avisa antes de salir: se queda en este dispositivo
  function salir() {
    if (pendientes.length > 0) setConfirmarSalida(true)
    else logout()
  }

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
          to={esAdmin ? '/admin' : '/'}
          aria-label={esAdmin ? 'nectara: ir a la administración' : 'nectara: ir al panel'}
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
            onClick={salir}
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
          {/* grid-flow-col + auto-cols-fr: tantas columnas iguales como secciones (5, o 2 del admin) */}
          <ul className="grid grid-flow-col auto-cols-fr md:flex md:flex-col md:gap-2 md:p-3">
            {(esAdmin ? seccionesAdmin : secciones).map(({ ruta, texto, Icono }) => (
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
              onClick={salir}
              className="flex min-h-[52px] shrink-0 flex-col items-center justify-center gap-1 rounded-lg text-sm font-semibold text-gris hover:bg-pizarra/5 hover:text-pizarra lg:min-h-11 lg:flex-row lg:gap-2 lg:px-3"
            >
              <LogOut size={22} aria-hidden="true" />
              Salir
            </button>
          </div>
        </nav>

        {/* min-w-0: sin él, una tabla ancha estira esta columna y toda la página hace scroll lateral */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <AvisoSinConexion userId={user.id} pendientes={pendientes} />
          {/* === null: una sesión guardada sin este dato no es un email sin confirmar. El admin no usa MaIA.
              key: al cambiar de email, el aviso empieza de cero */}
          {user.email_verified_at === null && !esAdmin && <AvisoEmail key={user.email} />}
          {/* scrollbar-gutter: el hueco de la barra siempre reservado, para que el contenido no salte.
              relative: lo sr-only (position absolute) se queda dentro del <main>; sin él se coloca respecto a la
              ventana, alarga la página y el scroll se lleva la cabecera */}
          <main
            id="contenido"
            tabIndex={-1}
            className={`relative min-h-0 flex-1 overflow-y-auto ${tamanoFondo} bg-no-repeat px-4 py-6 outline-none [scrollbar-gutter:stable] md:bg-(image:--fondo) md:p-8 print:overflow-visible print:bg-none print:p-0 ${fondoEnMovil ? 'bg-(image:--fondo)' : ''}`}
            // El fondo de un elemento con scroll no se mueve con el contenido: el paisaje queda siempre al pie.
            // En pantallas estrechas el dibujo no cabe y se recorta: se ve su parte derecha, donde están
            // MaIA, el gráfico del panel y el sol. En el móvil, más grande para que no quede diminuto
            // La imagen va en una variable CSS: así cada tamaño de pantalla decide si la usa
            style={fondo ? ({ '--fondo': `url("${fondo}")` } as CSSProperties) : undefined}
          >
            {/* min-h-full + flex-1: el pie móvil queda al fondo y no salta cuando llegan los datos */}
            <div className="flex min-h-full flex-col">
              <div className="flex-1">
                <Outlet />
              </div>
              {/* En móvil no hay barra lateral: enlaces legales y versión van al final de la página */}
              {/* Con paisaje de fondo, el pie cae encima del dibujo: una tarjeta crema translúcida lo hace legible */}
              <footer
                className={`mt-10 flex flex-col gap-4 md:hidden ${fondoEnMovil ? 'rounded-xl bg-crema/85 p-3 backdrop-blur-sm' : ''}`}
              >
                <PieLegal />
                <hr className="border-borde" />
                <p className="text-center text-[13px] text-black">© 2026 Nectara · v{version}</p>
              </footer>
            </div>
          </main>
          {/* Desde tablet, fuera del scroll, pegado al fondo y con una línea que lo separa del contenido.
              overflow-hidden + scrollbar-gutter: reserva el mismo hueco de barra de scroll que el <main>,
              así la línea termina justo donde termina el contenido */}
          <footer className="hidden shrink-0 overflow-hidden px-8 [scrollbar-gutter:stable] md:block print:hidden">
            <hr className="border-borde" />
            <p className="py-3 text-right text-[13px] text-black">© 2026 Nectara · v{version}</p>
          </footer>
        </div>
      </div>

      {confirmarSalida && (
        <Modal titulo="Hay registros sin enviar" onCerrar={() => setConfirmarSalida(false)}>
          <p>
            Lo que anotaste sin conexión y no ha llegado a Nectara se queda guardado en este dispositivo, sin
            cifrar. Se enviará cuando vuelvas a iniciar sesión aquí con tu cuenta.
          </p>
          <p className="mt-2">Si el dispositivo no es tuyo, espera a tener conexión y a que se envíe.</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setConfirmarSalida(false)}
              className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold hover:bg-pizarra/5"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={logout}
              className="min-h-12 rounded-lg bg-miel px-4 font-bold hover:brightness-95"
            >
              Cerrar sesión
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
