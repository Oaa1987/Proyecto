import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import ErrorDeCarga from './components/ErrorDeCarga'
import EstructuraApp from './components/EstructuraApp'
import RutaPrivada from './components/RutaPrivada'
import { AuthProvider } from './context/AuthProvider'
import { recordarAcceso } from './datos/ultimoAcceso'
import Admin from './pages/Admin'
import Apiarios from './pages/Apiarios'
import AvisoLegal from './pages/AvisoLegal'
import Base from './pages/Base'
import Cookies from './pages/Cookies'
import FichaApiario from './pages/FichaApiario'
import FichaColmena from './pages/FichaColmena'
import Login from './pages/Login'
import NoEncontrada from './pages/NoEncontrada'
import OlvidarContrasena from './pages/OlvidarContrasena'
import Panel from './pages/Panel'
// MaIA se carga aparte, solo al abrirla: arrastra react-markdown y remark-gfm, que nadie más usa
const AsistenteIA = lazy(() => import('./pages/Asistente_IA'))
import Perfil from './pages/Perfil'
import Privacidad from './pages/Privacidad'
import Registro from './pages/Registro'
import RegistroTratamientos from './pages/RegistroTratamientos'
import RestablecerContrasena from './pages/RestablecerContrasena'
import VerificarCorreo from './pages/VerificarCorreo'

// La URL canónica sigue a la página: con la fija de index.html ("/"), Google tomaba /login,
// /registro y las legales por copias de la portada y no las indexaba
// También anota si se pasa por el login o el registro, para la flecha de volver de las páginas legales
function SeguirRuta() {
  const { pathname } = useLocation()
  useEffect(() => {
    // !: la etiqueta canonical está siempre en index.html
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href = `https://nectara.es${pathname}`
    recordarAcceso(pathname)
  }, [pathname])
  return null
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <SeguirRuta />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/contrasena-olvidada" element={<OlvidarContrasena />} />
          {/* Esta dirección es la del enlace del correo (AppServiceProvider) */}
          <Route path="/restablecer-contrasena" element={<RestablecerContrasena />} />
          {/* Y esta, la del correo de bienvenida (User::enlaceVerificacion) */}
          <Route path="/verificar-correo" element={<VerificarCorreo />} />

          {/* Páginas legales: públicas, con o sin sesión */}
          <Route path="/aviso-legal" element={<AvisoLegal />} />
          <Route path="/privacidad" element={<Privacidad />} />
          <Route path="/cookies" element={<Cookies />} />

          {/* Rutas con sesión: comparten cabecera y menú (EstructuraApp), y cada página
              se pinta en su <Outlet /> */}
          <Route
            element={
              <RutaPrivada>
                <EstructuraApp />
              </RutaPrivada>
            }
          >
            <Route path="/" element={<Panel />} />
            <Route path="/apiarios" element={<Apiarios />} />
            <Route path="/apiarios/:id" element={<FichaApiario />} />
            <Route path="/apiarios/:id/tratamientos" element={<RegistroTratamientos />} />
            <Route path="/base" element={<Base />} />
            <Route path="/colmenas/:id" element={<FichaColmena />} />
            <Route
              path="/asistente-ia"
              element={
                <ErrorDeCarga>
                  <Suspense fallback={<p className="text-gris">Cargando...</p>}>
                    <AsistenteIA />
                  </Suspense>
                </ErrorDeCarga>
              }
            />
            <Route path="/perfil" element={<Perfil />} />
            <Route path="/admin" element={<Admin />} />
          </Route>

          {/* Cualquier otra dirección: página 404 (antes se redirigía al panel sin avisar) */}
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
