import { useEffect, useState, type SubmitEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { isAxiosError } from 'axios'
import { mensajeDeError } from '../api/errores'
import { ArrowLeft, Crown, MapPin } from 'lucide-react'
import api from '../api/client'
import { estadosColmena, tiposColmena } from '../datos/colmenas'
import FormularioColmena from '../components/FormularioColmena'
import FormularioApiario from '../components/FormularioApiario'
import FormularioTratamiento from '../components/FormularioTratamiento'
import FormularioAlimentacion from '../components/FormularioAlimentacion'
import Campo from '../components/Campo'
import Modal from '../components/Modal'
import MenuAcciones from '../components/MenuAcciones'
import type { Alimentacion, Apiario, Colmena, EstadoColmena, TipoColmena, Tratamiento } from '../tipos'

// En la ficha, el backend siempre manda el apiario con sus colmenas
type ApiarioConColmenas = Apiario & { colmenas: Colmena[] }
// La ficha emergente abierta
type FichaAbierta = 'editar' | 'colmena' | 'tratar' | 'alimentar' | 'eliminar'

// Enlace de vuelta al listado, arriba de la ficha y en la pantalla de error
function VolverAApiarios() {
  return (
    <Link
      to="/apiarios"
      className="-mx-2 mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-gris hover:bg-pizarra/5 hover:text-pizarra"
    >
      <ArrowLeft size={20} aria-hidden="true" />
      Mis apiarios
    </Link>
  )
}

// Cada colmena del apiario dibujada como una colmena: tejado, dos alzas, piquera y patas.
// Toda la tarjeta es un enlace a su ficha. El color de la madera cuenta su estado:
// muerta en gris, vendida a rayas verdes, enjambrada mitad madera y mitad gris
// (se fue media colonia) y huérfana con una corona tachada (sin reina)
const maderaPorEstado: Partial<Record<EstadoColmena, string>> = {
  muerta: 'bg-[#d6dcdc]',
  vendida: 'bg-[repeating-linear-gradient(135deg,#cfe3c4_0_10px,#b3d1a2_10px_20px)]',
  enjambrada: 'bg-[linear-gradient(to_right,var(--color-miel)_50%,#d6dcdc_50%)]',
}
const tejadoPorEstado: Partial<Record<EstadoColmena, string>> = { muerta: 'bg-gris', vendida: 'bg-verde' }

function TarjetaColmena({ colmena }: { colmena: Colmena }) {
  const madera = maderaPorEstado[colmena.estado] ?? 'bg-miel'

  return (
    <Link to={`/colmenas/${colmena.id}`} className="group block rounded-lg">
      {/* drop-shadow sigue la silueta (tejado, caja y patas); shadow haría un rectángulo */}
      <div className="flex flex-col drop-shadow-sm transition-transform group-hover:-translate-y-1 motion-reduce:transition-none">
        {/* Tejado: sobresale por los lados, como el de verdad */}
        <div className={`-mx-2 h-4 rounded-t-md ${tejadoPorEstado[colmena.estado] ?? 'bg-[#4a5555]'}`} />
        {/* Alza de arriba, con el código */}
        <div className={`flex items-center justify-between px-4 pt-3 pb-2 ${madera}`}>
          <p className="text-lg font-bold text-pizarra">{colmena.codigo}</p>
          {/* Corona tachada: falta la reina. El texto «Huérfana» de abajo ya lo dice para el lector de pantalla */}
          {colmena.estado === 'huerfana' && (
            <span aria-hidden="true" className="relative text-pizarra/70">
              <Crown size={22} strokeWidth={2} />
              <span className="absolute top-1/2 left-1/2 h-0.5 w-7 -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-rojo" />
            </span>
          )}
        </div>
        {/* Alza de abajo, separada por la junta entre las dos cajas, con la piquera al pie */}
        <div className={`relative border-t-2 border-black/10 px-4 pt-2 pb-6 ${madera}`}>
          <p className="text-sm text-pizarra">
            {tiposColmena[colmena.tipo]} · {estadosColmena[colmena.estado]}
          </p>
          <span
            aria-hidden="true"
            className="absolute bottom-2 left-1/2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-pizarra/80"
          />
        </div>
        {/* Patas */}
        <div aria-hidden="true" className="flex justify-between px-4">
          <span className="h-3 w-2.5 bg-[#7a6648]" />
          <span className="h-3 w-2.5 bg-[#7a6648]" />
        </div>
      </div>
    </Link>
  )
}

// Casillas para elegir colmenas en "Tratar varias" y "Alimentar varias".
// fieldset + legend: el lector de pantalla lee la leyenda al entrar en las casillas
function SelectorColmenas({
  leyenda,
  colmenas,
  seleccionadas,
  setSeleccionadas,
}: {
  leyenda: string
  colmenas: Colmena[]
  seleccionadas: number[]
  setSeleccionadas: (ids: number[]) => void
}) {
  const todasMarcadas = seleccionadas.length === colmenas.length

  // Marca o desmarca una colmena. Array nuevo con filter o [...]: React necesita un objeto nuevo para repintar
  function marcar(colmenaId: number) {
    setSeleccionadas(
      seleccionadas.includes(colmenaId)
        ? seleccionadas.filter((id) => id !== colmenaId)
        : [...seleccionadas, colmenaId],
    )
  }

  return (
    <fieldset className="flex flex-wrap gap-2">
      <legend className="mb-2 text-sm font-bold text-gris">{leyenda}</legend>
      <label className="flex min-h-11 items-center gap-2 rounded-lg border border-borde-control bg-white px-3 font-bold">
        <input
          type="checkbox"
          checked={todasMarcadas}
          onChange={() => setSeleccionadas(todasMarcadas ? [] : colmenas.map((colmena) => colmena.id))}
          className="size-5 accent-miel"
        />
        Todas
      </label>
      {colmenas.map((colmena) => (
        <label
          key={colmena.id}
          className="flex min-h-11 items-center gap-2 rounded-lg border border-borde-control bg-white px-3"
        >
          <input
            type="checkbox"
            checked={seleccionadas.includes(colmena.id)}
            onChange={() => marcar(colmena.id)}
            className="size-5 accent-miel"
          />
          {colmena.codigo}
        </label>
      ))}
    </fieldset>
  )
}

// Estados agrupados como se cuentan en el desglose. Vivas = activas y huérfanas
const gruposEstado: { texto: string; estados: EstadoColmena[] }[] = [
  { texto: 'Vivas', estados: ['activa', 'huerfana'] },
  { texto: 'Muertas', estados: ['muerta'] },
  { texto: 'Vendidas', estados: ['vendida'] },
  { texto: 'Enjambradas', estados: ['enjambrada'] },
]

// Desglose de las colmenas por tipo y, dentro de cada tipo, por estado.
// <details> nativo: se abre y cierra con ratón, teclado y lector de pantalla sin JavaScript
function DesgloseColmenas({ colmenas }: { colmenas: Colmena[] }) {
  // as: Object.keys siempre devuelve string[], aunque las claves sean los tipos de colmena
  const tipos = (Object.keys(tiposColmena) as TipoColmena[])
    .map((tipo) => ({ tipo, deEsteTipo: colmenas.filter((colmena) => colmena.tipo === tipo) }))
    .filter(({ deEsteTipo }) => deEsteTipo.length > 0)

  return (
    <details className="mt-8 mb-4">
      {/* El propio título es la pestaña que despliega. Sin flex: conserva el triángulo ▶ nativo */}
      <summary className="min-h-11 cursor-pointer py-2">
        <h2 className="inline text-xl">Colmenas Totales ({colmenas.length})</h2>
      </summary>
      <ul className="mt-2 flex flex-col gap-3 rounded-lg bg-white p-4 shadow-sm">
        {tipos.map(({ tipo, deEsteTipo }) => (
          <li key={tipo} className="flex flex-wrap gap-x-4 gap-y-1">
            <span className="font-bold">
              {tiposColmena[tipo]} {deEsteTipo.length}
            </span>
            {gruposEstado.map(({ texto, estados }) => {
              const cuantas = deEsteTipo.filter((colmena) => estados.includes(colmena.estado)).length
              // Solo los estados que tienen alguna colmena: sin ceros que no aportan
              return (
                cuantas > 0 && (
                  <span key={texto} className="text-gris">
                    {texto} {cuantas}
                  </span>
                )
              )
            })}
          </li>
        ))}
      </ul>
    </details>
  )
}

// Ficha de un apiario con sus colmenas (RF-10)
export default function FichaApiario() {
  const { id } = useParams()
  const [apiario, setApiario] = useState<ApiarioConColmenas | null>(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState<FichaAbierta | null>(null)
  const [password, setPassword] = useState('')
  const navigate = useNavigate()
  const [errorBorrar, setErrorBorrar] = useState('')
  const [borrando, setBorrando] = useState(false)
  const [seleccionadas, setSeleccionadas] = useState<number[]>([]) // ids de las colmenas marcadas
  const [aviso, setAviso] = useState('') // "Tratamiento registrado en 3 colmenas."

  useEffect(() => {
    api
      .get(`/apiarios/${id}`)
      .then(({ data }) => {
        setApiario(data)
        document.title = `${data.nombre} · Nectara`
      })
      .catch((err) => {
        // El backend responde 404 si no existe o si es de otro usuario
        setError(
          isAxiosError(err) && err.response?.status === 404
            ? 'Este apiario no existe.'
            : 'No se pudo cargar el apiario.',
        )
      })
      .finally(() => setCargando(false))
  }, [id]) // [id]: si cambia la URL, vuelve a pedir el apiario

  function cerrarModal() {
    setModal(null)
  }

  // El formulario la llama con la lista de colmenas recién creadas: las añadimos sin volver a pedir el apiario
  function anadirColmenas(nuevas: Colmena[]) {
    // Objeto y array nuevos: si solo hiciéramos push, React no vería el cambio y no repintaría
    setApiario((actual) => actual && { ...actual, colmenas: [...actual.colmenas, ...nuevas] })
    cerrarModal()
  }

  // Tras tratar o alimentar varias: cierra la ficha y dice en cuántas colmenas se guardó
  // que = "Tratamiento registrado" / "Alimentación registrada" (cada uno con su género)
  function registradoEnVarias(que: string, creados: unknown[]) {
    cerrarModal()
    setAviso(`${que} en ${creados.length} ${creados.length === 1 ? 'colmena' : 'colmenas'}.`)
  }

  // Abre "Tratar varias" o "Alimentar varias" sin colmenas marcadas
  function abrirVarias(cual: 'tratar' | 'alimentar') {
    setSeleccionadas([])
    setAviso('')
    setModal(cual)
  }

  async function borrarApiario(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault() // sin esto, el <form> recargaría la página
    setErrorBorrar('')
    setBorrando(true)
    try {
      // !: solo se llama desde la ficha de borrado, que se pinta con el apiario ya cargado
      await api.delete(`/apiarios/${apiario!.id}`, { data: { password } })
      navigate('/apiarios') // el apiario ya no existe: volvemos al listado
    } catch (err) {
      setErrorBorrar(mensajeDeError(err))
      setBorrando(false)
    }
  }

  // Mientras carga o si falla, apiario es null: hay que salir antes de leer apiario.nombre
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
        <VolverAApiarios />
        <p role="alert" className="font-semibold text-rojo">
          {error}
        </p>
      </>
    )
  }
  // Sin error y sin cargar ya no puede ser null; esta línea se lo dice a TypeScript
  if (!apiario) return null

  // Una colmena muerta o vendida no se trata ni se alimenta
  const cuidables = apiario.colmenas.filter((colmena) => !['muerta', 'vendida'].includes(colmena.estado))

  // Sin colmenas vivas no hay nada que tratar ni alimentar
  const hayVivas = cuidables.length > 0

  // Orden elegido por el usuario: Añadir primero y el resto alfabético; "Eliminar apiario" aparte al final, en rojo
  const acciones = [
    { texto: 'Añadir colmenas', onClick: () => setModal('colmena') },
    ...(hayVivas ? [{ texto: 'Alimentar varias colmenas', onClick: () => abrirVarias('alimentar') }] : []),
    ...(hayVivas ? [{ texto: 'Tratar varias colmenas', onClick: () => abrirVarias('tratar') }] : []),
    // Sin ninguna colmena no puede haber tratamientos. Con muertas o vendidas sí sale: su historial cuenta
    ...(apiario.colmenas.length > 0
      ? [{ texto: 'Ver registro de tratamientos', to: `/apiarios/${apiario.id}/tratamientos` }]
      : []),
    {
      texto: 'Eliminar apiario',
      peligro: true,
      onClick: () => {
        setPassword('')
        setErrorBorrar('')
        setModal('eliminar')
      },
    },
  ]

  return (
    <>
      <VolverAApiarios />

      {/* Título a la izquierda y acciones a la derecha; en el móvil, si no caben, las acciones bajan */}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-[28px]">{apiario.nombre}</h1>
          {apiario.ubicacion && (
            <p className="flex items-center gap-1.5 text-gris">
              <MapPin size={18} aria-hidden="true" className="shrink-0" />
              {apiario.ubicacion}
            </p>
          )}
          {apiario.descripcion && <p className="mt-2">{apiario.descripcion}</p>}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setModal('editar')}
            className="min-h-12 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95"
          >
            Editar apiario
          </button>
          <MenuAcciones etiqueta="Más acciones del apiario" acciones={acciones} />
        </div>
      </div>

      {aviso && (
        <p role="status" className="mt-4 rounded-lg bg-white px-3 py-2 font-semibold shadow-sm">
          {aviso}
        </p>
      )}

      {modal === 'editar' && (
        <Modal titulo="Editar apiario" onCerrar={cerrarModal}>
          <FormularioApiario
            inicial={{
              nombre: apiario.nombre,
              ubicacion: apiario.ubicacion ?? '',
              descripcion: apiario.descripcion ?? '',
            }}
            textoBoton="Guardar cambios"
            enviar={(datos) => api.put<Apiario>(`/apiarios/${apiario.id}`, datos)}
            onGuardado={(actualizado) => {
              setApiario({ ...apiario, ...actualizado })
              cerrarModal()
            }}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal === 'colmena' && (
        <Modal titulo="Añadir colmenas" onCerrar={cerrarModal}>
          <FormularioColmena
            textoBoton="Añadir colmenas"
            enviar={(datos) => api.post<Colmena[]>(`/apiarios/${apiario.id}/colmenas`, datos)}
            onGuardado={anadirColmenas}
            onCancelar={cerrarModal}
          />
        </Modal>
      )}

      {modal === 'tratar' && (
        <Modal titulo="Tratar varias colmenas" onCerrar={cerrarModal}>
          <FormularioTratamiento
            enviar={(datos) =>
              api.post<Tratamiento[]>(`/apiarios/${apiario.id}/tratamientos`, {
                ...datos,
                colmenas: seleccionadas,
              })
            }
            onCreado={(creados) => registradoEnVarias('Tratamiento registrado', creados)}
            onCancelar={cerrarModal}
          >
            <SelectorColmenas
              leyenda="Colmenas a tratar"
              colmenas={cuidables}
              seleccionadas={seleccionadas}
              setSeleccionadas={setSeleccionadas}
            />
          </FormularioTratamiento>
        </Modal>
      )}

      {modal === 'alimentar' && (
        <Modal titulo="Alimentar varias colmenas" onCerrar={cerrarModal}>
          <FormularioAlimentacion
            enviar={(datos) =>
              api.post<Alimentacion[]>(`/apiarios/${apiario.id}/alimentaciones`, {
                ...datos,
                colmenas: seleccionadas,
              })
            }
            onCreada={(creadas) => registradoEnVarias('Alimentación registrada', creadas)}
            onCancelar={cerrarModal}
          >
            <SelectorColmenas
              leyenda="Colmenas a alimentar"
              colmenas={cuidables}
              seleccionadas={seleccionadas}
              setSeleccionadas={setSeleccionadas}
            />
          </FormularioAlimentacion>
        </Modal>
      )}

      {modal === 'eliminar' && (
        <Modal titulo="Eliminar apiario" onCerrar={cerrarModal}>
          {/* Un <form> de verdad: así Enter en la contraseña envía, como en cualquier formulario */}
          <form onSubmit={borrarApiario}>
            <p className="mb-4 text-gris">
              Se borrarán el apiario
              {apiario.colmenas.length === 1 && ', su colmena'}
              {apiario.colmenas.length > 1 && `, sus ${apiario.colmenas.length} colmenas`} y todo su
              historial. No se puede deshacer.
            </p>
            <Campo
              id="password-borrar"
              etiqueta="Contraseña"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <p
              role="alert"
              className={
                errorBorrar
                  ? 'mt-3 rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo'
                  : 'sr-only'
              }
            >
              {errorBorrar}
            </p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              {/* Mismo orden que al borrar una colmena: Cancelar primero */}
              <button
                type="button"
                onClick={cerrarModal}
                className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5 md:min-h-[52px]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={borrando}
                className="min-h-12 rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
              >
                {borrando ? 'Eliminando…' : 'Eliminar apiario'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Sin colmenas no hay nada que desglosar: título fijo y el aviso */}
      {apiario.colmenas.length === 0 ? (
        <>
          <h2 className="mt-8 mb-4 text-xl">Colmenas Totales (0)</h2>
          <p className="text-gris">Este apiario aún no tiene colmenas.</p>
        </>
      ) : (
        <DesgloseColmenas colmenas={apiario.colmenas} />
      )}

      <hr className="my-6 border-gris/30" />

      <ul className="mt-6 grid gap-x-8 gap-y-6 px-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {apiario.colmenas.map((colmena) => (
          <li key={colmena.id}>
            {/* Toda la tarjeta es un enlace a la ficha de la colmena */}
            <TarjetaColmena colmena={colmena} />
          </li>
        ))}
      </ul>
    </>
  )
}
