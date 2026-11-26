// Valores de la base de datos → texto en pantalla.
// Los usan la ficha de la colmena y el formulario de revisión
export const nivelesVarroa = {
  nulo: 'Sin varroa',
  bajo: 'Bajo',
  medio: 'Medio',
  alto: 'Alto',
}

export const temperamentos = {
  tranquila: 'Tranquila',
  normal: 'Normal',
  agresiva: 'Agresiva',
}

export const estadosGenerales = {
  bueno: 'Bueno',
  regular: 'Regular',
  malo: 'Malo',
}

// Datos iniciales de un formulario: los del registro que se corrige o, al crear, los del formulario vacío.
// Solo se copian los campos del formulario; un null pasa a '' porque un input controlado no admite null
export function datosIniciales(vacio, registro) {
  if (!registro) return vacio
  return Object.fromEntries(Object.keys(vacio).map((campo) => [campo, registro[campo] ?? '']))
}

// Fecha de hoy en formato "2026-11-02" (el que usa <input type="date">).
// No usamos toISOString() porque da la fecha en UTC: de madrugada podría salir el día anterior
export function hoy() {
  const d = new Date()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

// "2026-11-02" → "2 nov 2026". Se construye la fecha con año, mes y día para que
// la zona horaria del navegador no la mueva al día anterior
export function formatearFecha(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}
