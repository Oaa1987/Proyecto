import type { EstadoGeneral, NivelVarroa, Temperamento } from '../tipos'

// Valores de la base de datos → texto en pantalla.
// Los usan la ficha de la colmena y el formulario de revisión
export const nivelesVarroa: Record<NivelVarroa, string> = {
  nulo: 'Sin varroa',
  bajo: 'Bajo',
  medio: 'Medio',
  alto: 'Alto',
}

export const temperamentos: Record<Temperamento, string> = {
  tranquila: 'Tranquila',
  normal: 'Normal',
  agresiva: 'Agresiva',
}

export const estadosGenerales: Record<EstadoGeneral, string> = {
  bueno: 'Bueno',
  regular: 'Regular',
  malo: 'Malo',
}

// Datos iniciales de un formulario: los del registro que se corrige o, al crear, los del formulario vacío.
// Solo se copian los campos del formulario; un null pasa a '' porque un input controlado no admite null
export function datosIniciales<T extends object>(
  vacio: T,
  registro?: Partial<Record<keyof T, unknown>> | null,
): T {
  if (!registro) return vacio
  const campos = Object.keys(vacio) as (keyof T)[]
  return Object.fromEntries(campos.map((campo) => [campo, registro[campo] ?? ''])) as T
}

// Fecha de hoy en formato "2026-11-02" (el que usa <input type="date">).
// No usamos toISOString() porque da la fecha en UTC: de madrugada podría salir el día anterior
export function hoy(): string {
  const d = new Date()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

// "2026-11-02" → "2 nov 2026". Se construye la fecha con año, mes y día para que
// la zona horaria del navegador no la mueva al día anterior
export function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
