import { useEffect, useState } from 'react'
import { Archive, Hexagon, Users } from 'lucide-react'
import api from '../api/client'
import { mensajeDeError } from '../api/errores'
import TarjetaResumen from '../components/TarjetaResumen'

// created_at llega como fecha y hora en UTC: se pasa a la hora local antes de mostrar el día
const formatearAlta = (fecha) =>
  new Date(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })

// Administración, fase 1: cuentas con cuántos apiarios y colmenas tienen, y los totales.
// La protección real está en el servidor (Gate "administrar"): a un apicultor la API le da 403
export default function Admin() {
  const [datos, setDatos] = useState(null) // null = aún no ha llegado
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Administración · Nectara'
    api
      .get('/admin/usuarios')
      .then(({ data }) => setDatos(data))
      // El 403 del Gate trae el mensaje de Laravel en inglés: aquí se explica en español
      .catch((err) =>
        setError(
          err.response?.status === 403 ? 'Esta página es solo para administradores.' : mensajeDeError(err),
        ),
      )
  }, [])

  return (
    <>
      <h1 className="text-[28px]">Administración</h1>
      <p className="mt-2 text-gris">Cuentas de Nectara y cuántos apiarios y colmenas tiene cada una.</p>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-rojo-claro px-3 py-2 text-sm font-semibold text-rojo">
          {error}
        </p>
      )}

      {!datos && !error && (
        <p role="status" className="mt-6 text-gris">
          Cargando las cuentas…
        </p>
      )}

      {datos && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <TarjetaResumen icono={Users} valor={datos.totales.usuarios} texto="Cuentas" />
            <TarjetaResumen icono={Hexagon} valor={datos.totales.apiarios} texto="Apiarios" />
            <TarjetaResumen icono={Archive} valor={datos.totales.colmenas} texto="Colmenas" />
          </div>

          <h2 className="mt-8 mb-3 text-xl">Cuentas</h2>
          {/* Igual que la tabla de tratamientos: en el móvil se desplaza de lado, también con el teclado */}
          <div
            className="overflow-x-auto rounded-xl bg-white shadow-sm"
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
                  <th scope="col" className="p-3 text-right">
                    Apiarios
                  </th>
                  <th scope="col" className="p-3 text-right">
                    Colmenas
                  </th>
                </tr>
              </thead>
              <tbody>
                {datos.usuarios.map((cuenta) => (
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
                    {/* tabular-nums: las cifras ocupan lo mismo y las columnas quedan alineadas */}
                    <td className="p-3 text-right tabular-nums">{cuenta.apiarios_count}</td>
                    <td className="p-3 text-right tabular-nums">{cuenta.colmenas_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}
