import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Euro, Minus, PackageCheck, Plus, TriangleAlert } from 'lucide-react'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import FormularioEnvasar from '../components/FormularioEnvasar'
import FormularioMaterial from '../components/FormularioMaterial'
import HistorialMaterial from '../components/HistorialMaterial'
import MenuAcciones from '../components/MenuAcciones'
import Modal from '../components/Modal'
import TarjetaResumen from '../components/TarjetaResumen'
import { useAuth } from '../context/useAuth'
import { gruposMaterial } from '../datos/materiales'
import type { Material } from '../tipos'

// La ficha abierta: crear y envasar no llevan material; corregir, historial y borrar, el de la fila
type FichaAbierta =
  | { accion: 'crear'; material?: undefined }
  | { accion: 'envasar'; material?: undefined }
  | { accion: 'corregir' | 'historial' | 'borrar'; material: Material }

const nombreCompleto = ({ nombre, medida }: Material) => (medida ? `${nombre} ${medida}` : nombre)

// numeric: 250 g va antes que 1000 g
const porNombre = (a: Material, b: Material) =>
  nombreCompleto(a).localeCompare(nombreCompleto(b), 'es', { numeric: true })

const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })

// Sin mínimo (null) nunca avisa
const quedaPoco = ({ cantidad, minimo }: Material) => minimo !== null && cantidad <= minimo

const claseCantidad =
  'flex size-12 items-center justify-center rounded-lg border border-pizarra bg-white hover:bg-pizarra/5 aria-disabled:opacity-40'

// La Base: inventario del material guardado y de los productos, en tres grupos (colmenar, envasado y productos)
export default function Base() {
  const [materiales, setMateriales] = useState<Material[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [error, setError] = useState('') // al cambiar una cantidad o borrar
  const [modal, setModal] = useState<FichaAbierta | null>(null)
  const [guardando, setGuardando] = useState<number | null>(null) // id del material que se está guardando
  const botonNuevo = useRef<HTMLButtonElement>(null)
  const { user, refrescarUsuario } = useAuth()
  // null = sin tocar: sigue al usuario, que AuthProvider refresca al abrir la app
  const [avisosElegidos, setAvisos] = useState<boolean | null>(null)
  const avisos = avisosElegidos ?? user?.avisos_base ?? false

  useEffect(() => {
    document.title = 'Base · Nectara'
    api
      .get('/materiales')
      .then(({ data }) => setMateriales(data))
      .catch(() => setErrorCarga('No se pudo cargar el inventario.'))
      .finally(() => setCargando(false))
  }, [])

  function abrir(ficha: FichaAbierta) {
    setError('')
    setModal(ficha)
  }

  // Sirve para el nuevo y para el corregido: quita el anterior, si lo había, y pone el que devuelve la API
  function poner(material: Material) {
    setMateriales((lista) => [...lista.filter(({ id }) => id !== material.id), material])
  }

  // La cantidad en pantalla es siempre la guardada: cambia cuando contesta la API, y hasta entonces
  // no se admite otra pulsación
  async function sumar(material: Material, cuanto: number) {
    const cantidad = material.cantidad + cuanto
    if (guardando || cantidad < 0) return
    setError('')
    setGuardando(material.id)
    try {
      const { data } = await api.put<Material>(`/materiales/${material.id}`, {
        ...material,
        cantidad,
        origen: 'ajuste',
      })
      poner(data)
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setGuardando(null)
    }
  }

  async function borrar({ id }: Material) {
    setError('')
    setGuardando(id)
    try {
      await api.delete(`/materiales/${id}`)
      // flushSync: la fila desaparece ya, y con ella el botón que abrió la ficha; el foco pasa a uno que sigue
      flushSync(() => {
        setModal(null)
        setMateriales((lista) => lista.filter((material) => material.id !== id))
      })
      botonNuevo.current?.focus()
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setGuardando(null)
    }
  }

  // El interruptor cambia al momento; si el servidor falla, vuelve a como estaba
  async function cambiarAvisos(activos: boolean) {
    setError('')
    setAvisos(activos)
    try {
      await api.put('/materiales/avisos', { activos })
      refrescarUsuario() // la sesión guardada también, para que no vuelva al valor viejo al recargar
    } catch (err) {
      setError(mensajeDeError(err))
      setAvisos(!activos)
    }
  }

  // Solo cuentan los materiales con precio
  const conPrecio = materiales.filter(({ precio }) => precio !== null)
  const valorInventario = conPrecio.reduce(
    (total, { cantidad, precio }) => total + cantidad * Number(precio),
    0,
  )

  // Unidades de producto por nombre, sumando sus formatos: { Miel: 40, Polen: 10 }
  const productos = materiales
    .filter(({ grupo, cantidad }) => grupo === 'producto' && cantidad > 0)
    .reduce<Record<string, number>>(
      (suma, { nombre, cantidad }) => ({ ...suma, [nombre]: (suma[nombre] ?? 0) + cantidad }),
      {},
    )

  const mensajeError = (
    <p
      role="alert"
      className={
        error ? 'my-4 rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'
      }
    >
      {error}
    </p>
  )

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-[28px]">Base</h1>
        <button
          ref={botonNuevo}
          type="button"
          onClick={() => abrir({ accion: 'crear' })}
          className="flex min-h-12 shrink-0 items-center gap-2 rounded-lg bg-miel px-4 font-bold text-pizarra hover:brightness-95 md:min-h-13"
        >
          <Plus size={20} aria-hidden="true" />
          Nuevo material
        </button>
      </div>

      {cargando && (
        <p role="status" className="text-gris">
          Cargando…
        </p>
      )}
      {errorCarga && (
        <p role="alert" className="font-semibold text-rojo">
          {errorCarga}
        </p>
      )}
      {modal?.accion !== 'borrar' && mensajeError}

      {!cargando && materiales.length > 0 && (
        <div className="mb-4">
          {/* Tres columnas solo desde lg: más estrecho, un valor de cuatro cifras no cabe */}
          <div className="grid gap-4 lg:grid-cols-3">
            <TarjetaResumen
              icono={TriangleAlert}
              valor={materiales.filter(quedaPoco).length}
              texto="Quedan poco"
            />
            <TarjetaResumen
              icono={Euro}
              // Sin ningún precio no hay valor que sumar: «—» en vez de un 0,00 € engañoso
              valor={
                <span className="tabular-nums">{conPrecio.length ? euros.format(valorInventario) : '—'}</span>
              }
              texto="Valor del inventario"
            />
            <TarjetaResumen
              icono={PackageCheck}
              // Solo el grupo Productos: unidades listas para vender, de todos los formatos
              valor={Object.values(productos).reduce((total, cantidad) => total + cantidad, 0)}
              texto="Productos disponibles"
            />
          </div>
          {Object.keys(productos).length > 0 && (
            <p className="mt-2 text-sm text-gris">
              {Object.entries(productos)
                .sort(([a], [b]) => a.localeCompare(b, 'es'))
                .map(([nombre, cantidad]) => `${nombre}: ${cantidad}`)
                .join(' · ')}
            </p>
          )}
          {conPrecio.length < materiales.length && (
            <p className="mt-2 text-sm text-gris">El valor solo cuenta lo que tiene precio.</p>
          )}
        </div>
      )}

      {!cargando && !errorCarga && (
        <div className="mb-4 flex items-start gap-3 rounded-xl bg-white p-4 shadow-sm">
          {/* Igual que el de las tareas de MaIA: switch="" lo pinta como interruptor donde el navegador lo admite */}
          <input
            id="avisos-base"
            type="checkbox"
            {...{ switch: '' }}
            checked={avisos}
            onChange={(e) => cambiarAvisos(e.target.checked)}
            aria-describedby="avisos-base-ayuda"
            className="mt-0.5 size-6 shrink-0"
          />
          <div>
            <label htmlFor="avisos-base" className="block font-bold">
              Avisarme por correo cuando quede poco
            </label>
            <p id="avisos-base-ayuda" className="text-sm text-gris">
              Cada lunes a las 7:30, si algún material está en su mínimo o por debajo, te llega un correo con
              la lista. Si no falta nada, no se envía.
            </p>
          </div>
        </div>
      )}

      {!cargando && !errorCarga && (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          {Object.entries(gruposMaterial).map(([grupo, { titulo, nombres }]) => {
            const delGrupo = materiales.filter((material) => material.grupo === grupo).sort(porNombre)

            return (
              <section key={grupo} aria-labelledby={`grupo-${grupo}`}>
                <div className="mb-2 flex items-center justify-between gap-4">
                  <h2 id={`grupo-${grupo}`} className="text-xl">
                    {titulo}
                  </h2>
                  {grupo === 'envasado' && delGrupo.length > 0 && (
                    <button
                      type="button"
                      onClick={() => abrir({ accion: 'envasar' })}
                      className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5"
                    >
                      Envasar
                    </button>
                  )}
                </div>
                {delGrupo.length === 0 && (
                  <p className="rounded-xl bg-white p-4 text-gris shadow-sm">
                    Nada anotado. Aquí van, por ejemplo: {nombres.join(', ').toLowerCase()}.
                  </p>
                )}
                <ul className="grid gap-3">
                  {delGrupo.map((material) => {
                    const nombre = nombreCompleto(material)
                    const ocupado = guardando === material.id

                    return (
                      <li
                        key={material.id}
                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl bg-white p-4 shadow-sm"
                      >
                        {/* basis-40: si no caben el nombre y los botones, los botones bajan a otra línea */}
                        <div className="min-w-0 flex-1 basis-40 wrap-anywhere">
                          <h3 className="text-lg">{material.nombre}</h3>
                          {material.medida && <p className="text-sm font-semibold">{material.medida}</p>}
                          {quedaPoco(material) && (
                            <p className="mt-1 inline-block rounded-md bg-miel-claro px-2 py-0.5 text-sm font-bold text-miel-oscuro">
                              Queda poco (aviso en {material.minimo})
                            </p>
                          )}
                          {(material.precio !== null || material.proveedor) && (
                            <p className="text-sm">
                              {[
                                material.precio !== null && euros.format(Number(material.precio)),
                                material.proveedor,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                          {material.notas && (
                            <p className="text-sm whitespace-pre-line text-gris">{material.notas}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {/* aria-disabled y no disabled: un botón desactivado pierde el foco del teclado */}
                          <button
                            type="button"
                            onClick={() => sumar(material, -1)}
                            aria-disabled={ocupado || material.cantidad === 0}
                            aria-label={`Quitar uno: ${nombre}`}
                            className={claseCantidad}
                          >
                            <Minus size={20} aria-hidden="true" />
                          </button>
                          <span role="status" className="min-w-14 text-center text-xl font-bold tabular-nums">
                            {material.cantidad}
                          </span>
                          <button
                            type="button"
                            onClick={() => sumar(material, 1)}
                            aria-disabled={ocupado}
                            aria-label={`Añadir uno: ${nombre}`}
                            className={claseCantidad}
                          >
                            <Plus size={20} aria-hidden="true" />
                          </button>
                          <MenuAcciones
                            etiqueta={`Acciones de ${nombre}`}
                            acciones={[
                              { texto: 'Corregir', onClick: () => abrir({ accion: 'corregir', material }) },
                              { texto: 'Historial', onClick: () => abrir({ accion: 'historial', material }) },
                              {
                                texto: 'Borrar',
                                onClick: () => abrir({ accion: 'borrar', material }),
                                peligro: true,
                              },
                            ]}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
      )}

      {(modal?.accion === 'crear' || modal?.accion === 'corregir') && (
        <Modal
          titulo={modal.accion === 'crear' ? 'Nuevo material' : 'Corregir material'}
          onCerrar={() => setModal(null)}
        >
          <FormularioMaterial
            inicial={modal.material}
            textoBoton={modal.accion === 'crear' ? 'Guardar material' : 'Guardar cambios'}
            enviar={(datos) =>
              modal.accion === 'crear'
                ? api.post<Material>('/materiales', datos)
                : api.put<Material>(`/materiales/${modal.material.id}`, datos)
            }
            onGuardado={(material) => {
              poner(material)
              setModal(null)
            }}
            onCancelar={() => setModal(null)}
          />
        </Modal>
      )}

      {modal?.accion === 'envasar' && (
        <Modal titulo="Envasar" onCerrar={() => setModal(null)}>
          <FormularioEnvasar
            envasado={materiales.filter(({ grupo }) => grupo === 'envasado').sort(porNombre)}
            onGuardado={(lista) => {
              setMateriales(lista)
              setModal(null)
            }}
            onCancelar={() => setModal(null)}
          />
        </Modal>
      )}

      {modal?.accion === 'historial' && (
        <Modal titulo={`Historial de ${nombreCompleto(modal.material)}`} onCerrar={() => setModal(null)}>
          <HistorialMaterial materialId={modal.material.id} />
        </Modal>
      )}

      {modal?.accion === 'borrar' && (
        <Modal titulo="Borrar material" onCerrar={() => setModal(null)}>
          <p>
            Se borrará «{nombreCompleto(modal.material)}» del inventario. No se puede deshacer. Si solo se te
            ha acabado, déjalo a 0.
          </p>
          {mensajeError}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setModal(null)}
              className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5 md:min-h-13"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => borrar(modal.material)}
              disabled={guardando !== null}
              className="min-h-12 rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95 disabled:opacity-60 md:min-h-13"
            >
              Borrar
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
