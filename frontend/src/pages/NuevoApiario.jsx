import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import FormularioApiario from '../components/FormularioApiario'

// Alta de un apiario (RF-08)
export default function NuevoApiario() {
  const navigate = useNavigate()

  useEffect(() => {
    document.title = 'Nuevo apiario · Nectara'
  }, [])

  return (
    <>
      <h1 className="mb-4 text-[28px]">Nuevo apiario</h1>
      <FormularioApiario
        textoBoton="Guardar apiario"
        enviar={(datos) => api.post('/apiarios', datos)}
        onGuardado={(data) => navigate(`/apiarios/${data.id}`)}
        onCancelar={() => navigate('/apiarios')}
      />
    </>
  )
}
