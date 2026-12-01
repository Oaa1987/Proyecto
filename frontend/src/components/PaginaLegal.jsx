import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '../context/useAuth'
import PieLegal from './PieLegal'
import icono from '../assets/nectara-icono.webp'

// Estructura común del aviso legal, la política de privacidad, la de cookies y la página 404.
// Son públicas: se pueden leer con o sin sesión iniciada
export default function PaginaLegal({ titulo, actualizada, children }) {
  const { user } = useAuth()

  // Título de la pestaña propio de cada página (WCAG 2.4.2) y vuelta al principio al entrar
  useEffect(() => {
    document.title = `${titulo} · Nectara`
    window.scrollTo(0, 0)
    return () => {
      document.title = 'Nectara'
    }
  }, [titulo])

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-pizarra text-crema">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <img src={icono} alt="" width="29" height="32" />
          <span className="font-titulo text-[22px] font-semibold">Nectara</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 md:py-10">
        <div className="flex flex-wrap gap-x-6">
          <Link
            to={user ? '/' : '/login'}
            className="inline-flex min-h-11 items-center gap-1 font-bold text-miel-oscuro underline"
          >
            <ArrowLeft size={20} strokeWidth={2} aria-hidden="true" />
            {user ? 'Volver a la aplicación' : 'Volver al inicio de sesión'}
          </Link>
          {/* Sin sesión, a las políticas se llega a menudo desde el registro. Solo las políticas
              llevan fecha de actualización: así la página 404 no muestra este enlace */}
          {!user && actualizada && (
            <Link
              to="/registro"
              className="inline-flex min-h-11 items-center gap-1 font-bold text-miel-oscuro underline"
            >
              <ArrowLeft size={20} strokeWidth={2} aria-hidden="true" />
              Volver al registro
            </Link>
          )}
        </div>

        <h1 className="mt-4 text-[28px]">{titulo}</h1>
        {actualizada && <p className="mt-1 text-sm text-gris">Última actualización: {actualizada}</p>}

        <div className="texto-legal">{children}</div>
      </main>

      <footer className="border-t border-borde px-4 py-6">
        <PieLegal />
      </footer>
    </div>
  )
}
