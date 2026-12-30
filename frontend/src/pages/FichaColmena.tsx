import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { isAxiosError } from 'axios'
import api from '../api/client'
import { estadosColmena, tiposColmena } from '../datos/colmenas'
import { mensajeDeError } from '../api/errores'
import { hoy } from '../datos/revisiones'
import FormularioReina from '../components/FormularioReina'
import FormularioRevision from '../components/FormularioRevision'
import FormularioTratamiento from '../components/FormularioTratamiento'
import FormularioAlimentacion from '../components/FormularioAlimentacion'
import FormularioColmena from '../components/FormularioColmena'
import HistorialColmena, {
  type OpcionHistorial,
  type Registro,
  type TipoHistorial,
} from '../components/HistorialColmena'
import Modal from '../components/Modal'
import MenuAcciones from '../components/MenuAcciones'
import type { Alimentacion, ApiarioBreve, Colmena, Reina, Revision, Tratamiento } from '../tipos'

// Cada tipo del historial: su ruta en la API (que es también su lista en la colmena) y su nombre
const tiposRegistro = {
  reina: { ruta: 'reinas', nombre: 'reina' },
  revision: { ruta: 'revisiones', nombre: 'revisión' },
  tratamiento: { ruta: 'tratamientos', nombre: 'tratamiento' },
  alimentacion: { ruta: 'alimentaciones', nombre: 'alimentación' },
} as const satisfies Record<TipoHistorial, { ruta: string; nombre: string }>

// La ficha siempre llega con su apiario y sus cuatro listas (el backend las carga con with())
type FichaCompleta = Colmena & {
  apiario: ApiarioBreve
  revisiones: Revision[]
  tratamientos: Tratamiento[]
  alimentaciones: Alimentacion[]
  reinas: Reina[]
}
type RutaRegistro = (typeof tiposRegistro)[TipoHistorial]['ruta']
type FichaAbierta =
  | 'editar'
  | 'revision'
  | 'tratamiento'
  | 'alimentacion'
  | 'reina'
  | 'eliminar'
  | 'elegir'
  | 'corregir'
  | 'borrar'
type RegistroAbierto = {
  accion: 'corregir' | 'borrar'
  tipo: TipoHistorial
  opciones?: OpcionHistorial[]
  dato?: Registro
}

// Tras elegir "Corregir" o "Borrar" en el menú de un panal: lista de sus registros para escoger cuál.
// opciones: [{ dato, texto }] en el mismo orden que el panal (de lo más reciente a lo más antiguo)
function ElegirRegistro({
  opciones,
  onElegir,
}: {
  opciones: OpcionHistorial[]
  onElegir: (dato: Registro) => void
}) {
  return (
    <ul className="flex flex-col gap-2">
      {opciones.map(({ dato, texto }) => (
        <li key={dato.id}>
          <button
            type="button"
            onClick={() => onElegir(dato)}
            className="flex min-h-12 w-full items-center rounded-lg border border-borde bg-white px-4 text-left font-semibold text-pizarra hover:bg-pizarra/5"
          >
            {texto}
          </button>
        </li>
      ))}
    </ul>
  )
}

// Confirmación de borrado, sin contraseña: para la colmena y para los registros de su historial
function ConfirmarBorrado({
  aviso,
  textoBoton,
  error,
  borrando,
  onConfirmar,
  onCancelar,
}: {
  aviso: string
  textoBoton: string
  error: string
  borrando: boolean
  onConfirmar: (e: FormEvent<HTMLFormElement>) => void
  onCancelar: () => void
}) {
  return (
    <form onSubmit={onConfirmar}>
      <p className="text-gris">{aviso}</p>
      <p
        role="alert"
        className={
          error ? 'mt-3 rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'
        }
      >
        {error}
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        {/* Cancelar primero: es donde cae el foco, así un Enter sin querer no borra nada */}
        <button
          type="button"
          onClick={onCancelar}
          className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5 md:min-h-[52px]"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={borrando}
          className="min-h-12 rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {borrando ? 'Eliminando…' : textoBoton}
        </button>
      </div>
    </form>
  )
}

// Enlace de vuelta: al apiario de la colmena si ya lo conocemos, si no al listado
function Volver({ apiario }: { apiario?: ApiarioBreve }) {
  return (
    <Link
      to={apiario ? `/apiarios/${apiario.id}` : '/apiarios'}
      className="-mx-2 mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-gris hover:bg-pizarra/5 hover:text-pizarra"
    >
      <ArrowLeft size={20} aria-hidden="true" />
      {apiario ? apiario.nombre : 'Mis apiarios'}
    </Link>
  )
}

// Ficha de una colmena con su historial de revisiones, tratamientos y alimentaciones (FU-08, FU-09 y FU-10)
export default function FichaColmena() {
  const { id } = useParams()
  const [colmena, setColmena] = useState<FichaCompleta | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  // Qué ficha emergente está abierta: 'editar', 'revision', 'tratamiento', 'alimentacion', 'reina', 'eliminar',
  // 'elegir', 'corregir', 'borrar' o null. Las tres últimas actúan sobre registro: { accion, tipo, opciones, dato }
  // (opciones: los registros entre los que elegir; dato: el elegido)
  const [modal, setModal] = useState<FichaAbierta | null>(null)
  const [registro, setRegistro] = useState<RegistroAbierto | null>(null)
  const navigate = useNavigate()
  const [errorBorrar, setErrorBorrar] = useState('')
  const [borrando, setBorrando] = useState(false)

  function cerrarModal() {
    setModal(null)
  }

  useEffect(() => {
    api
      .get<FichaCompleta>(`/colmenas/${id}`)
      .then(({ data }) => {
        setColmena(data)
        document.title = `Colmena ${data.codigo} · Nectara`
      })
      .catch((err) => {
        // El backend responde 404 si no existe o si es de otro usuario
        setError(
          isAxiosError(err) && err.response?.status === 404
            ? 'Esta colmena no existe.'
            : 'No se pudo cargar la colmena.',
        )
      })
      .finally(() => setCargando(false))
  }, [id])

  // Se ha enviado algo de lo anotado sin conexión: se vuelve a pedir la ficha, que trae ya su id de verdad
  useEffect(() => {
    function recargar() {
      api
        .get<FichaCompleta>(`/colmenas/${id}`)
        .then(({ data }) => setColmena(data))
        .catch(() => {})
    }
    window.addEventListener('pendientes', recargar)
    return () => window.removeEventListener('pendientes', recargar)
  }, [id])

  async function borrarColmena(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorBorrar('')
    setBorrando(true)
    try {
      // !: este formulario solo se pinta con la colmena ya cargada
      await api.delete(`/colmenas/${colmena!.id}`)
      navigate(`/apiarios/${colmena!.apiario.id}`) // volvemos a la ficha de su apiario
    } catch (err) {
      setErrorBorrar(mensajeDeError(err))
      setBorrando(false)
    }
  }

  // El formulario la llama con la revisión recién guardada: la añadimos sin volver a pedir la colmena.
  // Va al principio porque el historial está ordenado de la más reciente a la más antigua
  function anadirRevision(revision: Revision) {
    setColmena((actual) => actual && { ...actual, revisiones: [revision, ...actual.revisiones] })
    cerrarModal()
  }

  // Aquí sí reordenamos por fecha de inicio: se suele anotar un tratamiento días después de empezarlo.
  // "2026-11-03" se ordena bien como texto; localeCompare al revés = de la más reciente a la más antigua
  function anadirTratamiento(tratamiento: Tratamiento) {
    setColmena(
      (actual) =>
        actual && {
          ...actual,
          tratamientos: [tratamiento, ...actual.tratamientos].sort((a, b) =>
            b.fecha_inicio.localeCompare(a.fecha_inicio),
          ),
        },
    )
    cerrarModal()
  }

  // Sustituye un registro de la lista (ruta: 'tratamientos', 'revisiones'...) por su versión guardada.
  // Los panales ya ordenan por fecha al pintar, así que una fecha corregida queda en su sitio
  function sustituir(ruta: RutaRegistro, dato: Registro) {
    setColmena(
      (actual) =>
        actual && {
          ...actual,
          // as: dato es del mismo tipo que la lista de su ruta (lo garantiza tiposRegistro)
          [ruta]: (actual[ruta] as Registro[]).map((r) => (r.id === dato.id ? dato : r)),
        },
    )
  }

  // El tratamiento que se acaba de finalizar
  function actualizarTratamiento(tratamiento: Tratamiento) {
    sustituir('tratamientos', tratamiento)
  }

  // Desde el menú de un panal: si solo hay un registro, se abre directamente; si hay varios, primero se elige
  function abrirRegistro(accion: 'corregir' | 'borrar', tipo: TipoHistorial, opciones: OpcionHistorial[]) {
    setErrorBorrar('')
    if (opciones.length === 1) {
      setRegistro({ accion, tipo, dato: opciones[0].dato })
      setModal(accion)
    } else {
      setRegistro({ accion, tipo, opciones })
      setModal('elegir')
    }
  }

  // !: registro, porque solo se elige desde la ficha 'elegir', que abrirRegistro ha preparado
  function elegirRegistro(dato: Registro) {
    setRegistro({ ...registro!, dato })
    setModal(registro!.accion)
  }

  function guardarCorreccion(dato: Registro) {
    sustituir(tiposRegistro[registro!.tipo].ruta, dato)
    cerrarModal()
  }

  async function borrarRegistro(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    // !: solo se borra desde la ficha 'borrar', que ya tiene el registro elegido
    const { tipo, dato } = registro!
    const { ruta } = tiposRegistro[tipo]
    setErrorBorrar('')
    setBorrando(true)
    try {
      await api.delete(`/${ruta}/${dato!.id}`)
      // Si era la reina activa, la colmena se queda sin reina activa (el backend no reactiva la anterior)
      setColmena(
        (actual) =>
          actual && { ...actual, [ruta]: (actual[ruta] as Registro[]).filter((r) => r.id !== dato!.id) },
      )
      cerrarModal()
    } catch (err) {
      setErrorBorrar(mensajeDeError(err))
    } finally {
      setBorrando(false)
    }
  }

  function anadirAlimentacion(alimentacion: Alimentacion) {
    setColmena(
      (actual) =>
        actual && {
          ...actual,
          alimentaciones: [alimentacion, ...actual.alimentaciones].sort((a, b) =>
            b.fecha.localeCompare(a.fecha),
          ),
        },
    )
    cerrarModal()
  }

  // La nueva queda activa y la anterior pasa al historial, igual que hace el backend en su transacción
  function anadirReina(reina: Reina) {
    setColmena(
      (actual) =>
        actual && {
          ...actual,
          reinas: [
            reina,
            ...actual.reinas.map((r) => (r.activa ? { ...r, activa: false, fecha_retirada: hoy() } : r)),
          ],
        },
    )
    cerrarModal()
  }

  if (cargando) {
    return (
      <p role="status" className="text-gris">
        Cargando…
      </p>
    )
  }

  if (error) {
    return (
      <>
        <Volver />
        <p role="alert" className="font-semibold text-rojo">
          {error}
        </p>
      </>
    )
  }

  // Sin error y sin cargar ya no puede ser null; el guarda se lo dice también a TypeScript
  if (!colmena) {
    return null
  }

  // Una colmena muerta o vendida ya no se trata, ni se alimenta, ni cambia de reina
  const viva = !['muerta', 'vendida'].includes(colmena.estado)
  const acciones = [
    { texto: 'Nueva revisión', onClick: () => setModal('revision') },
    ...(viva
      ? [
          { texto: 'Nuevo tratamiento', onClick: () => setModal('tratamiento') },
          { texto: 'Nueva alimentación', onClick: () => setModal('alimentacion') },
          { texto: 'Registrar o sustituir reina', onClick: () => setModal('reina') },
        ]
      : []),
    {
      texto: 'Eliminar colmena',
      peligro: true,
      onClick: () => {
        setErrorBorrar('')
        setModal('eliminar')
      },
    },
  ]

  return (
    <>
      <Volver apiario={colmena.apiario} />

      {/* Título a la izquierda y acciones a la derecha; en el móvil, si no caben, las acciones bajan */}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-[28px]">Colmena {colmena.codigo}</h1>
          <p className="text-gris">
            {tiposColmena[colmena.tipo]} · {estadosColmena[colmena.estado]}
          </p>
          {colmena.notas && <p className="mt-2 whitespace-pre-line">{colmena.notas}</p>}
          {!viva && (
            <p className="mt-2 text-sm text-gris">
              Una colmena muerta o vendida no se puede tratar, alimentar ni cambiar de reina.
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setModal('editar')}
            className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
          >
            Editar colmena
          </button>
          <MenuAcciones etiqueta="Más acciones de la colmena" acciones={acciones} />
        </div>
      </div>

      {modal === 'editar' && (
        <Modal titulo="Editar colmena" onCerrar={cerrarModal}>
          <FormularioColmena
            inicial={{
              codigo: colmena.codigo,
              tipo: colmena.tipo,
              estado: colmena.estado,
              fecha_alta: colmena.fecha_alta ?? '',
              notas: colmena.notas ?? '',
            }}
            textoBoton="Guardar cambios"
            enviar={(datos) => api.put<Colmena>(`/colmenas/${colmena.id}`, datos)}
            onGuardado={(actualizada) => {
              setColmena((actual) => actual && { ...actual, ...actualizada })
              cerrarModal()
            }}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal === 'revision' && (
        <Modal titulo="Nueva revisión" onCerrar={cerrarModal}>
          {/* inicial y colmenaId explícitos: FormularioRevision sigue en JS y TypeScript ve todas sus props obligatorias */}
          <FormularioRevision
            colmenaId={colmena.id}
            inicial={undefined}
            onCreada={anadirRevision}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal === 'tratamiento' && (
        <Modal titulo="Nuevo tratamiento" onCerrar={cerrarModal}>
          <FormularioTratamiento
            enviar={(datos) => api.post<Tratamiento>(`/colmenas/${colmena.id}/tratamientos`, datos)}
            onCreado={anadirTratamiento}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal === 'alimentacion' && (
        <Modal titulo="Nueva alimentación" onCerrar={cerrarModal}>
          <FormularioAlimentacion
            colmenaId={colmena.id}
            onCreada={anadirAlimentacion}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {/* Registrar o sustituir la reina (RF-17). Todas sus reinas (RF-18) están en el historial, filtrando por "Reinas" */}
      {modal === 'reina' && (
        <Modal titulo="Registrar o sustituir reina" onCerrar={cerrarModal}>
          <FormularioReina colmenaId={colmena.id} onCreada={anadirReina} onCancelar={cerrarModal} />
        </Modal>
      )}

      {modal === 'eliminar' && (
        <Modal titulo="Eliminar colmena" onCerrar={cerrarModal}>
          <ConfirmarBorrado
            aviso='Se borrarán la colmena y todo su historial. No se puede deshacer. Si quieres conservarlo, cambia su estado a "Muerta" o "Vendida".'
            textoBoton="Eliminar colmena"
            error={errorBorrar}
            borrando={borrando}
            onConfirmar={borrarColmena}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal === 'elegir' && registro && (
        <Modal
          titulo={`¿Qué ${tiposRegistro[registro.tipo].nombre} quieres ${registro.accion}?`}
          onCerrar={cerrarModal}
        >
          <ElegirRegistro opciones={registro.opciones ?? []} onElegir={elegirRegistro} />
        </Modal>
      )}

      {/* Corregir un registro del historial: el mismo formulario del alta, con sus datos y un PUT */}
      {modal === 'corregir' && registro && (
        <Modal titulo={`Corregir ${tiposRegistro[registro.tipo].nombre}`} onCerrar={cerrarModal}>
          {/* as en los formularios: el panal de cada tipo solo da registros de ese tipo */}
          {registro.tipo === 'revision' && (
            <FormularioRevision
              colmenaId={undefined}
              inicial={registro.dato as Revision}
              onCreada={guardarCorreccion}
              onCancelar={cerrarModal}
            />
          )}
          {registro.tipo === 'tratamiento' && (
            <FormularioTratamiento
              inicial={registro.dato as Tratamiento}
              enviar={(datos) => api.put<Tratamiento>(`/tratamientos/${registro.dato!.id}`, datos)}
              onCreado={guardarCorreccion}
              onCancelar={cerrarModal}
            />
          )}
          {registro.tipo === 'alimentacion' && (
            <FormularioAlimentacion
              inicial={registro.dato as Alimentacion}
              onCreada={guardarCorreccion}
              onCancelar={cerrarModal}
            />
          )}
          {registro.tipo === 'reina' && (
            <FormularioReina
              inicial={registro.dato as Reina}
              onCreada={guardarCorreccion}
              onCancelar={cerrarModal}
            />
          )}
        </Modal>
      )}

      {modal === 'borrar' && registro && (
        <Modal titulo={`Borrar ${tiposRegistro[registro.tipo].nombre}`} onCerrar={cerrarModal}>
          <ConfirmarBorrado
            aviso="Se borrará este registro del historial. No se puede deshacer."
            textoBoton="Borrar"
            error={errorBorrar}
            borrando={borrando}
            onConfirmar={borrarRegistro}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      <HistorialColmena
        colmena={colmena}
        onFinalizado={actualizarTratamiento}
        onCorregirOBorrar={abrirRegistro}
      />
    </>
  )
}
