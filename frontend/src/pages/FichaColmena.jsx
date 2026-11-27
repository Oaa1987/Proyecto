import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import api from '../api/client'
import { estadosColmena, tiposColmena } from '../datos/colmenas'
import { mensajeDeError } from '../api/errores'
import { estadosGenerales, formatearFecha, hoy, nivelesVarroa, temperamentos } from '../datos/revisiones'
import { motivosTratamiento } from '../datos/tratamientos'
import { coloresMarca, origenesReina } from '../datos/reinas'
import FormularioReina from '../components/FormularioReina'
import FormularioRevision from '../components/FormularioRevision'
import FormularioTratamiento from '../components/FormularioTratamiento'
import { tiposAlimentacion, unidadesAlimentacion } from '../datos/alimentaciones'
import FormularioAlimentacion from '../components/FormularioAlimentacion'
import FormularioColmena from '../components/FormularioColmena'
import Campo from '../components/Campo'
import Desplegable from '../components/Desplegable'
import Modal from '../components/Modal'
import celdas from '../assets/panal-celdas.svg'
import MenuAcciones from '../components/MenuAcciones'

// Mismo orden que los panales del historial
const tiposHistorial = {
  todo: 'Todo',
  reina: 'Reinas',
  revision: 'Revisiones',
  tratamiento: 'Tratamientos',
  alimentacion: 'Alimentación',
}

// Cada tipo del historial: su ruta en la API (que es también su lista en la colmena) y su nombre
const tiposRegistro = {
  reina: { ruta: 'reinas', nombre: 'reina' },
  revision: { ruta: 'revisiones', nombre: 'revisión' },
  tratamiento: { ruta: 'tratamientos', nombre: 'tratamiento' },
  alimentacion: { ruta: 'alimentaciones', nombre: 'alimentación' },
}

// Tras elegir "Corregir" o "Borrar" en el menú de un panal: lista de sus registros para escoger cuál.
// opciones: [{ dato, texto }] en el mismo orden que el panal (de lo más reciente a lo más antiguo)
function ElegirRegistro({ opciones, onElegir }) {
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
function ConfirmarBorrado({ aviso, textoBoton, error, borrando, onConfirmar, onCancelar }) {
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
          className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={borrando}
          className="min-h-12 rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95 disabled:opacity-60"
        >
          {borrando ? 'Eliminando…' : textoBoton}
        </button>
      </div>
    </form>
  )
}

// Enlace de vuelta: al apiario de la colmena si ya lo conocemos, si no al listado
function Volver({ apiario }) {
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

// Cada tipo de dato va en su cuadro de panal, como los que se sacan de la colmena al revisarla.
// La barra de arriba sobresale un poco por los lados: son las orejetas por donde se sujeta el cuadro
// menu: el título convertido en botón que despliega corregir y borrar (no lo hay si el panal está vacío)
function CuadroPanal({ titulo, menu, children }) {
  return (
    <section>
      <h3 className="mb-2 text-lg font-bold">{menu || titulo}</h3>
      <div className="h-3 rounded-sm bg-[#a8783f] md:h-5" />
      <div
        className="mx-4 min-h-24 border-x-10 border-b-10 border-[#c99a5b] p-3 md:mx-6 md:p-5"
        style={{ backgroundImage: `url("${celdas}")` }}
      >
        {children}
      </div>
    </section>
  )
}

// Una revisión del historial. Solo muestra los datos que se anotaron
function TarjetaRevision({ revision }) {
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold">{formatearFecha(revision.fecha)}</p>
      <p className="text-sm text-gris">Estado general: {estadosGenerales[revision.estado_general]}</p>

      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <li>Reina: {revision.reina_vista ? 'vista' : 'no vista'}</li>
        <li>Puesta: {revision.hay_puesta ? 'sí' : 'no'}</li>
        {/* != null: el 0 sí se muestra (0 cuadros), solo se oculta si no se midió */}
        {revision.cuadros_cria != null && <li>Cuadros de cría: {revision.cuadros_cria}</li>}
        {revision.cuadros_miel != null && <li>Cuadros de miel: {revision.cuadros_miel}</li>}
        {revision.nivel_varroa && <li>Varroa: {nivelesVarroa[revision.nivel_varroa]}</li>}
        {revision.temperamento && <li>Temperamento: {temperamentos[revision.temperamento]}</li>}
      </ul>

      {revision.observaciones && <p className="mt-2 whitespace-pre-line">{revision.observaciones}</p>}
    </li>
  )
}

// Pone fecha de fin a un tratamiento en curso (RF-22). Por defecto hoy, pero se puede elegir otro día
function FinalizarTratamiento({ tratamiento, onFinalizado }) {
  const [fechaFin, setFechaFin] = useState(hoy())
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function finalizar(e) {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      const { data } = await api.patch(`/tratamientos/${tratamiento.id}/finalizar`, { fecha_fin: fechaFin })
      onFinalizado(data)
    } catch (err) {
      // 422: fecha no válida (viene en errors) o ya finalizado (solo en message)
      setError(
        err.response?.status === 422
          ? (err.response.data.errors?.fecha_fin?.[0] ?? err.response.data.message)
          : mensajeDeError(err),
      )
    } finally {
      setCargando(false)
    }
  }

  return (
    <form onSubmit={finalizar} className="mt-3 flex flex-wrap items-end gap-3">
      <div>
        {/* id con el del tratamiento: puede haber varios en curso en la misma ficha */}
        <label htmlFor={`fecha-fin-${tratamiento.id}`} className="block text-sm font-bold text-gris">
          Fecha de fin
        </label>
        <input
          id={`fecha-fin-${tratamiento.id}`}
          type="date"
          required
          min={tratamiento.fecha_inicio}
          max={hoy()}
          value={fechaFin}
          onChange={(e) => setFechaFin(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `fecha-fin-${tratamiento.id}-error` : undefined}
          className="mt-1 block min-h-12 rounded-lg border border-borde-control bg-white px-3 text-base text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra aria-[invalid=true]:border-rojo"
        />
      </div>
      <button
        type="submit"
        disabled={cargando}
        className="min-h-12 rounded-lg border-2 border-pizarra px-4 font-bold text-pizarra hover:bg-pizarra/5 disabled:opacity-60"
      >
        {cargando ? 'Guardando…' : 'Finalizar'}
      </button>
      {error && (
        <p
          id={`fecha-fin-${tratamiento.id}-error`}
          role="alert"
          className="w-full text-sm font-semibold text-rojo"
        >
          {error}
        </p>
      )}
    </form>
  )
}

// Un tratamiento está "en curso" (RF-21) si no tiene fin o si su fin previsto aún no ha llegado.
// Las fechas "2026-11-05" se comparan bien como texto
function TarjetaTratamiento({ tratamiento, onFinalizado }) {
  const { fecha_inicio, fecha_fin } = tratamiento
  const enCurso = !fecha_fin || fecha_fin > hoy()

  // Cada texto se calcula solo en su caso: formatearFecha(null) rompería la página
  let periodo = `En curso desde el ${formatearFecha(fecha_inicio)}`
  if (fecha_fin && enCurso) periodo += `, fin previsto el ${formatearFecha(fecha_fin)}`
  else if (fecha_fin) periodo = `Del ${formatearFecha(fecha_inicio)} al ${formatearFecha(fecha_fin)}`

  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold">
        {tratamiento.producto} · {motivosTratamiento[tratamiento.motivo]}
      </p>
      <p className="text-sm text-gris">{periodo}</p>

      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {tratamiento.materia_activa && <li>Materia activa: {tratamiento.materia_activa}</li>}
        {tratamiento.dosis && <li>Dosis: {tratamiento.dosis}</li>}
      </ul>

      {tratamiento.observaciones && <p className="mt-2 whitespace-pre-line">{tratamiento.observaciones}</p>}

      {enCurso && <FinalizarTratamiento tratamiento={tratamiento} onFinalizado={onFinalizado} />}
    </li>
  )
}

// Una alimentación del historial; la cantidad llega como "2.50" y se muestra como "2,5"
function TarjetaAlimentacion({ alimentacion }) {
  const { fecha, tipo, cantidad, unidad, observaciones } = alimentacion
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold">{formatearFecha(fecha)}</p>
      <p className="text-sm text-gris">{tiposAlimentacion[tipo]}</p>
      <p className="text-sm text-gris">
        {Number(cantidad).toLocaleString('es-ES')} {unidadesAlimentacion[unidad]}
      </p>
      {observaciones && <p className="mt-2 whitespace-pre-line">{observaciones}</p>}
    </li>
  )
}

// Una reina en el historial (RF-17 y RF-18)
function TarjetaReina({ reina }) {
  return (
    <li className="rounded-xl bg-white p-4 shadow-sm">
      <p className="font-bold">
        {reina.anio_nacimiento ? `Nacida en ${reina.anio_nacimiento}` : 'Año de nacimiento desconocido'}
      </p>
      <p className="text-sm text-gris">
        {reina.marcada ? `Marcada en ${coloresMarca[reina.color_marca]?.toLowerCase()}` : 'Sin marcar'} ·
        Origen: {origenesReina[reina.origen].toLowerCase()}
      </p>
      {reina.fecha_retirada && (
        <p className="text-sm text-gris">Sustituida el {formatearFecha(reina.fecha_retirada)}</p>
      )}
    </li>
  )
}

// Ficha de una colmena con su historial de revisiones, tratamientos y alimentaciones (FU-08, FU-09 y FU-10)
export default function FichaColmena() {
  const { id } = useParams()
  const [colmena, setColmena] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  // Qué ficha emergente está abierta: 'editar', 'revision', 'tratamiento', 'alimentacion', 'reina', 'eliminar',
  // 'elegir', 'corregir', 'borrar' o null. Las tres últimas actúan sobre registro: { accion, tipo, opciones, dato }
  // (opciones: los registros entre los que elegir; dato: el elegido)
  const [modal, setModal] = useState(null)
  const [registro, setRegistro] = useState(null)
  const navigate = useNavigate()
  const [errorBorrar, setErrorBorrar] = useState('')
  const [borrando, setBorrando] = useState(false)
  const [filtroTipo, setFiltroTipo] = useState('todo')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')

  function cerrarModal() {
    setModal(null)
  }

  useEffect(() => {
    api
      .get(`/colmenas/${id}`)
      .then(({ data }) => {
        setColmena(data)
        document.title = `Colmena ${data.codigo} · Nectara`
      })
      .catch((err) => {
        // El backend responde 404 si no existe o si es de otro usuario
        setError(err.response?.status === 404 ? 'Esta colmena no existe.' : 'No se pudo cargar la colmena.')
      })
      .finally(() => setCargando(false))
  }, [id])

  async function borrarColmena(e) {
    e.preventDefault()
    setErrorBorrar('')
    setBorrando(true)
    try {
      await api.delete(`/colmenas/${colmena.id}`)
      navigate(`/apiarios/${colmena.apiario.id}`) // volvemos a la ficha de su apiario
    } catch (err) {
      setErrorBorrar(mensajeDeError(err))
      setBorrando(false)
    }
  }

  // El formulario la llama con la revisión recién guardada: la añadimos sin volver a pedir la colmena.
  // Va al principio porque el historial está ordenado de la más reciente a la más antigua
  function anadirRevision(revision) {
    setColmena({ ...colmena, revisiones: [revision, ...colmena.revisiones] })
    cerrarModal()
  }

  // Aquí sí reordenamos por fecha de inicio: se suele anotar un tratamiento días después de empezarlo.
  // "2026-11-03" se ordena bien como texto; localeCompare al revés = de la más reciente a la más antigua
  function anadirTratamiento(tratamiento) {
    const tratamientos = [tratamiento, ...colmena.tratamientos].sort((a, b) =>
      b.fecha_inicio.localeCompare(a.fecha_inicio),
    )
    setColmena({ ...colmena, tratamientos })
    cerrarModal()
  }

  // Sustituye un registro de la lista (ruta: 'tratamientos', 'revisiones'...) por su versión guardada.
  // Los panales ya ordenan por fecha al pintar, así que una fecha corregida queda en su sitio
  function sustituir(ruta, dato) {
    setColmena({ ...colmena, [ruta]: colmena[ruta].map((r) => (r.id === dato.id ? dato : r)) })
  }

  // El tratamiento que se acaba de finalizar
  function actualizarTratamiento(tratamiento) {
    sustituir('tratamientos', tratamiento)
  }

  // Desde el menú de un panal: si solo hay un registro, se abre directamente; si hay varios, primero se elige
  function abrirRegistro(accion, tipo, opciones) {
    setErrorBorrar('')
    if (opciones.length === 1) {
      setRegistro({ accion, tipo, dato: opciones[0].dato })
      setModal(accion)
    } else {
      setRegistro({ accion, tipo, opciones })
      setModal('elegir')
    }
  }

  function elegirRegistro(dato) {
    setRegistro({ ...registro, dato })
    setModal(registro.accion)
  }

  function guardarCorreccion(dato) {
    sustituir(tiposRegistro[registro.tipo].ruta, dato)
    cerrarModal()
  }

  async function borrarRegistro(e) {
    e.preventDefault()
    const { ruta } = tiposRegistro[registro.tipo]
    setErrorBorrar('')
    setBorrando(true)
    try {
      await api.delete(`/${ruta}/${registro.dato.id}`)
      // Si era la reina activa, la colmena se queda sin reina activa (el backend no reactiva la anterior)
      setColmena({ ...colmena, [ruta]: colmena[ruta].filter((r) => r.id !== registro.dato.id) })
      cerrarModal()
    } catch (err) {
      setErrorBorrar(mensajeDeError(err))
    } finally {
      setBorrando(false)
    }
  }

  function anadirAlimentacion(alimentacion) {
    const alimentaciones = [alimentacion, ...colmena.alimentaciones].sort((a, b) =>
      b.fecha.localeCompare(a.fecha),
    )
    setColmena({ ...colmena, alimentaciones })
    cerrarModal()
  }

  // La nueva queda activa y la anterior pasa al historial, igual que hace el backend en su transacción
  function anadirReina(reina) {
    const anteriores = colmena.reinas.map((r) =>
      r.activa ? { ...r, activa: false, fecha_retirada: hoy() } : r,
    )
    setColmena({ ...colmena, reinas: [reina, ...anteriores] })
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
  // RF-27: un panal por tipo de dato, cada uno de lo más reciente a lo más antiguo.
  // fecha: el campo por el que se filtra y se ordena cada tipo
  const panales = [
    {
      tipo: 'reina',
      titulo: 'Reinas',
      vacio: 'No hay reinas registradas.',
      datos: colmena.reinas,
      // created_at lleva hora ("2026-11-05T10:00:00Z"): sin recortarla, con "Hasta" ese mismo día la reina quedaría fuera
      fecha: (dato) => dato.created_at.slice(0, 10),
      resumen: (dato) => (dato.anio_nacimiento ? `nacida en ${dato.anio_nacimiento}` : 'año desconocido'),
      tarjeta: (dato) => <TarjetaReina key={dato.id} reina={dato} />,
    },
    {
      tipo: 'revision',
      titulo: 'Revisiones',
      vacio: 'No hay revisiones registradas.',
      datos: colmena.revisiones,
      fecha: (dato) => dato.fecha,
      resumen: (dato) => `estado ${estadosGenerales[dato.estado_general].toLowerCase()}`,
      tarjeta: (dato) => <TarjetaRevision key={dato.id} revision={dato} />,
    },
    {
      tipo: 'tratamiento',
      titulo: 'Tratamientos',
      vacio: 'No hay tratamientos registrados.',
      datos: colmena.tratamientos,
      fecha: (dato) => dato.fecha_inicio,
      resumen: (dato) => dato.producto,
      tarjeta: (dato) => (
        <TarjetaTratamiento key={dato.id} tratamiento={dato} onFinalizado={actualizarTratamiento} />
      ),
    },
    {
      tipo: 'alimentacion',
      titulo: 'Alimentación',
      vacio: 'No hay alimentaciones registradas.',
      datos: colmena.alimentaciones,
      fecha: (dato) => dato.fecha,
      resumen: (dato) => tiposAlimentacion[dato.tipo],
      tarjeta: (dato) => <TarjetaAlimentacion key={dato.id} alimentacion={dato} />,
    },
  ]
    .filter((panal) => filtroTipo === 'todo' || panal.tipo === filtroTipo)
    .map((panal) => ({
      ...panal,
      // Las fechas "2026-11-05" se comparan bien como texto, igual que en TarjetaTratamiento
      datos: panal.datos
        .filter((dato) => (!desde || panal.fecha(dato) >= desde) && (!hasta || panal.fecha(dato) <= hasta))
        .toSorted((a, b) => panal.fecha(b).localeCompare(panal.fecha(a))),
    }))
  const hayFiltroDeFechas = Boolean(desde || hasta)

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
            enviar={(datos) => api.put(`/colmenas/${colmena.id}`, datos)}
            onGuardado={(actualizada) => {
              setColmena({ ...colmena, ...actualizada })
              cerrarModal()
            }}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal === 'revision' && (
        <Modal titulo="Nueva revisión" onCerrar={cerrarModal}>
          <FormularioRevision colmenaId={colmena.id} onCreada={anadirRevision} />
        </Modal>
      )}

      {modal === 'tratamiento' && (
        <Modal titulo="Nuevo tratamiento" onCerrar={cerrarModal}>
          <FormularioTratamiento
            enviar={(datos) => api.post(`/colmenas/${colmena.id}/tratamientos`, datos)}
            onCreado={anadirTratamiento}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal === 'alimentacion' && (
        <Modal titulo="Nueva alimentación" onCerrar={cerrarModal}>
          <FormularioAlimentacion colmenaId={colmena.id} onCreada={anadirAlimentacion} />
        </Modal>
      )}

      {/* Registrar o sustituir la reina (RF-17). Todas sus reinas (RF-18) están en el historial, filtrando por "Reinas" */}
      {modal === 'reina' && (
        <Modal titulo="Registrar o sustituir reina" onCerrar={cerrarModal}>
          <FormularioReina colmenaId={colmena.id} onCreada={anadirReina} />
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

      {modal === 'elegir' && (
        <Modal
          titulo={`¿Qué ${tiposRegistro[registro.tipo].nombre} quieres ${registro.accion}?`}
          onCerrar={cerrarModal}
        >
          <ElegirRegistro opciones={registro.opciones} onElegir={elegirRegistro} />
        </Modal>
      )}

      {/* Corregir un registro del historial: el mismo formulario del alta, con sus datos y un PUT */}
      {modal === 'corregir' && (
        <Modal titulo={`Corregir ${tiposRegistro[registro.tipo].nombre}`} onCerrar={cerrarModal}>
          {registro.tipo === 'revision' && (
            <FormularioRevision inicial={registro.dato} onCreada={guardarCorreccion} />
          )}
          {registro.tipo === 'tratamiento' && (
            <FormularioTratamiento
              inicial={registro.dato}
              enviar={(datos) => api.put(`/tratamientos/${registro.dato.id}`, datos)}
              onCreado={guardarCorreccion}
              onCancelar={cerrarModal}
            />
          )}
          {registro.tipo === 'alimentacion' && (
            <FormularioAlimentacion inicial={registro.dato} onCreada={guardarCorreccion} />
          )}
          {registro.tipo === 'reina' && (
            <FormularioReina inicial={registro.dato} onCreada={guardarCorreccion} />
          )}
        </Modal>
      )}

      {modal === 'borrar' && (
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

      <section className="mt-8">
        <h2 className="mb-4 text-xl">Historial</h2>

        {/* Filtros (RF-27): por tipo y por fechas. Un filtro vacío no filtra */}
        <div className="mb-4 grid max-w-3xl gap-4 sm:grid-cols-3">
          <Desplegable
            id="filtro-tipo"
            etiqueta="Mostrar"
            opciones={tiposHistorial}
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
          />
          <Campo
            id="desde"
            etiqueta="Desde"
            type="date"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
          />
          <Campo
            id="hasta"
            etiqueta="Hasta"
            type="date"
            value={hasta}
            onChange={(e) => setHasta(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-8">
          {panales.map(({ tipo, titulo, vacio, datos, fecha, resumen, tarjeta }) => {
            // Se elige entre lo que se ve en el panal (respeta los filtros de fechas)
            const opciones = datos.map((dato) => ({
              dato,
              texto: `${formatearFecha(fecha(dato))} · ${resumen(dato)}`,
            }))
            const titular = `${titulo} (${datos.length})`
            const menu = datos.length > 0 && (
              <MenuAcciones
                texto={titular}
                claseBoton="-mx-2 flex min-h-11 items-center gap-2 rounded-lg px-2 font-bold text-pizarra hover:bg-pizarra/5 aria-expanded:bg-pizarra/5"
                acciones={[
                  { texto: 'Corregir', onClick: () => abrirRegistro('corregir', tipo, opciones) },
                  { texto: 'Borrar', peligro: true, onClick: () => abrirRegistro('borrar', tipo, opciones) },
                ]}
              />
            )
            return (
              <CuadroPanal key={tipo} titulo={titular} menu={menu}>
                {datos.length === 0 ? (
                  <p className="w-fit rounded-lg bg-white/90 px-3 py-2 text-gris">
                    {hayFiltroDeFechas ? 'No hay nada en estas fechas.' : vacio}
                  </p>
                ) : (
                  // tarjeta(dato) pinta la tarjeta de su tipo; es una función y no un componente para no crearlo en cada render
                  <ul className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
                    {datos.map((dato) => tarjeta(dato))}
                  </ul>
                )}
              </CuadroPanal>
            )
          })}
        </div>
      </section>
    </>
  )
}
