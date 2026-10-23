import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import RutaPrivada from './components/RutaPrivada'
import { AuthProvider } from './context/AuthProvider'
import Apiarios from './pages/Apiarios'
import Login from './pages/Login'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/apiarios"
            element={
              <RutaPrivada>
                <Apiarios />
              </RutaPrivada>
            }
          />
          <Route path="*" element={<Navigate to="/apiarios" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
