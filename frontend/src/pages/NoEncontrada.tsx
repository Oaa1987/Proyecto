import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import PaginaLegal from '../components/PaginaLegal'
import abeja from '../assets/abeja-vuelo.webp'

// Página 404: cualquier dirección que no existe. Usa la misma estructura que las páginas legales,
// con el enlace de vuelta a la app o al login según haya sesión
export default function NoEncontrada() {
  const { pathname } = useLocation()

  // noindex: que los buscadores no guarden direcciones que no existen (el servidor responde 200 a todo)
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.append(meta)
    return () => meta.remove()
  }, [])

  return (
    <PaginaLegal titulo="Página no encontrada">
      <p>
        La dirección <strong className="break-all">{pathname}</strong> no existe. Puede que el enlace esté mal
        escrito o que la página se haya borrado.
      </p>
      {/* La abeja de la portada que se ha ido volando. Decorativa: alt vacío; width/height evitan saltos */}
      <img src={abeja} alt="" width="320" height="268" className="mx-auto mt-8 w-56 md:w-72" />
    </PaginaLegal>
  )
}
