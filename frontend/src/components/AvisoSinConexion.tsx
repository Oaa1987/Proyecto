import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CloudOff } from 'lucide-react'
import { quitarDeCola, type RegistroPendiente } from '../api/cola'
import type { Alimentacion, Revision, Tratamiento } from '../tipos'
import type { usePendientes } from '../api/usePendientes'
import Modal from './Modal'
import { TarjetaAlimentacion, TarjetaRevision, TarjetaTratamiento } from './TarjetasHistorial'

// La clave es el nombre de la lista en la ficha de la colmena.
// La cola guarda lo que se escribió en el formulario, con los mismos campos que el registro: de ahí los as
const tipos: Record<string, { nombre: string; tarjeta: (dato: RegistroPendiente) => ReactNode }> = {
  revisiones: {
    nombre: 'Revisión',
    tarjeta: (dato) => <TarjetaRevision revision={dato as unknown as Revision} />,
  },
  tratamientos: {
    nombre: 'Tratamiento',
    tarjeta: (dato) => <TarjetaTratamiento tratamiento={dato as unknown as Tratamiento} />,
  },
  alimentaciones: {
    nombre: 'Alimentación',
    tarjeta: (dato) => <TarjetaAlimentacion alimentacion={dato as unknown as Alimentacion} />,
  },
}

const registros = (n: number) => `${n} ${n === 1 ? 'registro' : 'registros'}`
// -mx-2: el texto del botón queda alineado con el resto aunque pase a la línea de abajo
const claseBoton = '-mx-2 min-h-11 rounded-lg px-2 font-bold underline hover:bg-pizarra/5'

// Franja sobre el contenido: avisa de que se ven datos de la copia y de lo que falta por enviar.
// Los rechazados se descartan aquí y no en su tarjeta: si la colmena se borró, su ficha ya no se puede abrir
export default function AvisoSinConexion({
  userId,
  pendientes,
}: {
  userId: number
  pendientes: ReturnType<typeof usePendientes>
}) {
  const [deCopia, setDeCopia] = useState(false)
  const [revisando, setRevisando] = useState(false)
  const rechazados = pendientes.filter(({ registro }) => registro.error)
  const porEnviar = pendientes.length - rechazados.length

  // client.js avisa de si los datos han venido del servidor o de la copia
  useEffect(() => {
    const alCambiar = (e: Event) => setDeCopia((e as CustomEvent<boolean>).detail)
    window.addEventListener('copia', alCambiar)
    return () => window.removeEventListener('copia', alCambiar)
  }, [])

  function descartar(registro: RegistroPendiente) {
    quitarDeCola(userId, registro.id)
    window.dispatchEvent(new Event('pendientes')) // la ficha abierta deja de mostrarlo
    if (rechazados.length === 1) setRevisando(false)
  }

  return (
    <>
      {/* Siempre en la página, aunque vacía: un lector de pantalla solo anuncia lo que cambia dentro de un role="status" */}
      <div role="status" className="shrink-0 print:hidden">
        {(deCopia || pendientes.length > 0) && (
          <div className="flex items-start gap-2 bg-miel-claro px-4 py-1 text-base text-miel-oscuro md:px-8">
            <CloudOff className="mt-3 size-5 shrink-0" aria-hidden="true" />
            <div className="flex min-w-0 flex-wrap items-center gap-x-4">
              {deCopia && (
                <>
                  <p className="py-2.5">
                    No se pudo conectar con Nectara. Los apiarios y las colmenas son los de la última copia
                    guardada en este dispositivo.
                  </p>
                  <button type="button" onClick={() => window.location.reload()} className={claseBoton}>
                    Volver a intentarlo
                  </button>
                </>
              )}
              {porEnviar > 0 && <p className="py-2.5">{registros(porEnviar)} por enviar.</p>}
              {rechazados.length > 0 && (
                <>
                  <p className="py-2.5">{registros(rechazados.length)} sin poder enviarse.</p>
                  <button type="button" onClick={() => setRevisando(true)} className={claseBoton}>
                    Revisar
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {revisando && rechazados.length > 0 && (
        <Modal titulo="Registros que no se pudieron enviar" onCerrar={() => setRevisando(false)}>
          <p className="text-gris">
            Si aún te hacen falta, anótalos otra vez con los datos corregidos antes de descartarlos. Al
            descartar un registro se borra de este dispositivo y no se puede recuperar.
          </p>
          <ul className="mt-4 flex flex-col gap-6">
            {rechazados.map(({ colmenaId, lista, registro }) => (
              <li key={registro.id}>
                <h3 className="mb-2 font-bold">{tipos[lista].nombre}</h3>
                <ul>{tipos[lista].tarjeta(registro)}</ul>
                <div className="mt-2 flex flex-wrap gap-3">
                  <Link
                    to={`/colmenas/${colmenaId}`}
                    onClick={() => setRevisando(false)}
                    className="flex min-h-11 items-center rounded-lg border border-pizarra bg-white px-4 font-bold hover:bg-pizarra/5"
                  >
                    Ir a la colmena
                  </Link>
                  <button
                    type="button"
                    onClick={() => descartar(registro)}
                    className="min-h-11 rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95"
                  >
                    Descartar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </>
  )
}
