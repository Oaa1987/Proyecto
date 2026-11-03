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
