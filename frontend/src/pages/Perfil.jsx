import { useEffect } from 'react'
import { useAuth } from '../context/useAuth'

// Datos de la cuenta. El usuario ya está en el contexto desde el login, así que no hace falta pedirlo a la API
export default function Perfil() {
  const { user } = useAuth()

  useEffect(() => {
    document.title = 'Perfil · Nectara'
  }, [])

  return (
    <>
      <h1 className="mb-4 text-[28px]">Mi perfil</h1>

      <div className="rounded-xl bg-white p-4 shadow-sm">
        <p>
          <strong>Nombre:</strong> {user.name}
        </p>
        <p>
          <strong>Email:</strong> {user.email}
        </p>
      </div>
    </>
  )
}
