import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { isAxiosError } from 'axios'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import Campo from '../components/Campo'
import Modal from '../components/Modal'
import type { Usuario } from '../tipos'

// created_at llega como fecha y hora en UTC: se pasa a la hora local antes de mostrar el día
const formatearAlta = (fecha: string) =>
  new Date(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })

// El 403 de Laravel llega en inglés: aquí se explica en español según lo que se intentaba
function mensajeAdmin(err: unknown, si403: string) {
  // isAxiosError: así TypeScript sabe que err trae response
  return isAxiosError(err) && err.response?.status === 403 ? si403 : mensajeDeError(err)
}

// Ficha para borrar la cuenta de un apicultor: avisa de lo que se pierde y pide la contraseña del admin
function BorrarCuenta({
  cuenta,
  onBorrada,
  onCancelar,
}: {
  cuenta: Usuario
  onBorrada: (cuenta: Usuario) => void
  onCancelar: () => void
}) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setCargando(true)
    try {
      await api.delete(`/admin/usuarios/${cuenta.id}`, { data: { password } })
      onBorrada(cuenta)
    } catch (err) {
      setError(mensajeAdmin(err, 'Desde aquí solo se pueden borrar cuentas de apicultores.'))
      setCargando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <p className="text-gris">
        Se borrarán la cuenta de <strong className="text-pizarra">{cuenta.name}</strong> ({cuenta.email}) y
        todos sus apiarios, colmenas, historial e inventario, y se cerrarán sus sesiones. No se puede
        deshacer.
      </p>
      <Campo
        id="password-admin"
        etiqueta="Tu contraseña, para confirmar"
        type="password"
        required
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <p
        role="alert"
        className={error ? 'rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo' : 'sr-only'}
      >
        {error}
      </p>
      {/* Mismo orden que en el resto de borrados: Cancelar primero */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onCancelar}
          className="min-h-12 rounded-lg border border-pizarra bg-white px-4 font-bold text-pizarra hover:bg-pizarra/5 md:min-h-[52px]"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={cargando}
          className="min-h-12 rounded-lg bg-rojo px-4 font-bold text-white hover:brightness-95 disabled:opacity-60 md:min-h-[52px]"
        >
          {cargando ? 'Borrando…' : 'Borrar la cuenta'}
        </button>
      </div>
    </form>
  )
}

// Administración: lista de cuentas y borrar las de apicultores.
// La protección real está en el servidor (Gate "administrar" y AdminDestroyUserRequest)
export default function Admin() {
  const [cuentas, setCuentas] = useState<Usuario[] | null>(null) // null = aún no ha llegado
  const [error, setError] = useState('')
  // Si se llega redirigido desde una página de apicultor, EstructuraApp manda aquí el porqué
  const [aviso, setAviso] = useState(useLocation().state?.aviso ?? '')
  const [aBorrar, setABorrar] = useState<Usuario | null>(null) // la cuenta de la ficha de borrado abierta
  // El botón que abrió la ficha desaparece con la fila: el foco pasa al aviso para no perderse
  const avisoRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    document.title = 'Administración · Nectara'
    api
      .get('/admin/usuarios')
      .then(({ data }) => setCuentas(data))
      .catch((err) => setError(mensajeAdmin(err, 'Esta página es solo para administradores.')))
  }, [])

  useEffect(() => {
    if (aviso) avisoRef.current?.focus()
  }, [aviso])

  function borrada(cuenta: Usuario) {
    setABorrar(null)
    setCuentas((lista) => lista && lista.filter((c) => c.id !== cuenta.id))
    setAviso(`Se ha borrado la cuenta de ${cuenta.name}.`)
  }

  // Cambia la cuenta a gratis o premium; la fila se actualiza con lo que devuelve el servidor
  async function cambiarPlan(cuenta: Usuario, plan: Usuario['plan']) {
    setError('')
    setAviso('')
    try {
      const { data } = await api.patch<Usuario>(`/admin/usuarios/${cuenta.id}/plan`, { plan })
      setCuentas((lista) => lista && lista.map((c) => (c.id === cuenta.id ? { ...c, ...data } : c)))
      setAviso(`La cuenta de ${cuenta.name} ahora es ${plan === 'premium' ? 'premium' : 'gratuita'}.`)
    } catch (err) {
      setError(mensajeAdmin(err, 'Solo se puede cambiar el plan de las cuentas de apicultores.'))
    }
  }

  return (
    <>
      <h1 className="text-[28px]">Administración</h1>
      <p className="mt-2 text-gris">
        Cuentas de Nectara. Desde aquí puedes cambiar el plan de un apicultor (gratuita o premium) o borrar su
        cuenta.
      </p>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo">
          {error}
        </p>
      )}

      {aviso && (
        <p
          ref={avisoRef}
          tabIndex={-1}
          role="status"
          className="mt-4 max-w-xl rounded-lg bg-white px-3 py-2 font-semibold shadow-sm"
        >
          {aviso}
        </p>
      )}

      {!cuentas && !error && (
        <p role="status" className="mt-6 text-gris">
          Cargando las cuentas…
        </p>
      )}

      {cuentas && (
        <>
          <h2 className="mt-6 mb-3 text-xl">Cuentas ({cuentas.length})</h2>
          {/* Igual que la tabla de tratamientos: en el móvil se desplaza de lado, también con el teclado.
              relative: el «Acciones» sr-only (position absolute) se queda dentro y no ensancha la página */}
          <div
            className="relative overflow-x-auto rounded-xl bg-white shadow-sm"
            tabIndex={0}
            role="region"
            aria-label="Cuentas"
          >
            <table className="w-full text-left text-sm">
              <thead className="border-b border-borde-control">
                <tr>
                  <th scope="col" className="p-3">
                    Nombre
                  </th>
                  <th scope="col" className="p-3">
                    Email
                  </th>
                  <th scope="col" className="p-3">
                    Alta
                  </th>
                  <th scope="col" className="p-3">
                    Plan
                  </th>
                  <th scope="col" className="p-3">
                    Usos de MaIA
                  </th>
                  <th scope="col" className="p-3">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {cuentas.map((cuenta) => (
                  <tr key={cuenta.id} className="border-b border-borde last:border-0">
                    <td className="p-3 font-bold">
                      {cuenta.name}
                      {cuenta.rol === 'admin' && (
                        <span className="ml-2 rounded-full bg-miel-claro px-2 py-0.5 text-xs font-semibold text-miel-oscuro">
                          Admin
                        </span>
                      )}
                    </td>
                    <td className="p-3">{cuenta.email}</td>
                    <td className="p-3 whitespace-nowrap">{formatearAlta(cuenta.created_at)}</td>
                    <td className="px-3 py-1">
                      {/* El plan solo existe para apicultores: el admin no usa MaIA */}
                      {cuenta.rol === 'apicultor' ? (
                        <select
                          value={cuenta.plan}
                          // as: el select solo tiene las opciones gratis y premium
                          onChange={(e) => cambiarPlan(cuenta, e.target.value as Usuario['plan'])}
                          aria-label={`Plan de ${cuenta.name}`}
                          className="min-h-11 rounded-lg border border-borde-control bg-white px-2 text-pizarra focus:border-miel focus:outline-none focus:ring-2 focus:ring-pizarra"
                        >
                          <option value="gratis">Gratuita</option>
                          <option value="premium">Premium</option>
                        </select>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      {cuenta.rol !== 'apicultor'
                        ? '—'
                        : cuenta.plan === 'gratis'
                          ? `${cuenta.usos_ia} de 10`
                          : 'Sin límite'}
                    </td>
                    <td className="px-3 py-1 text-right">
                      {/* Los administradores no se borran desde aquí (tampoco lo deja la API) */}
                      {cuenta.rol === 'apicultor' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAviso('')
                            setABorrar(cuenta)
                          }}
                          aria-label={`Borrar la cuenta de ${cuenta.name}`}
                          title="Borrar la cuenta"
                          className="inline-flex size-11 items-center justify-center rounded-lg text-gris hover:bg-pizarra/5 hover:text-rojo"
                        >
                          <Trash2 size={20} aria-hidden="true" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {aBorrar && (
        <Modal titulo="Borrar una cuenta" onCerrar={() => setABorrar(null)}>
          <BorrarCuenta cuenta={aBorrar} onBorrada={borrada} onCancelar={() => setABorrar(null)} />
        </Modal>
      )}
    </>
  )
}
