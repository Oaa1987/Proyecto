// Valores de la BD → texto de la interfaz (los mismos que los enum de la migración de reinas)
export const coloresMarca = {
  blanco: 'Blanco',
  amarillo: 'Amarillo',
  rojo: 'Rojo',
  verde: 'Verde',
  azul: 'Azul',
}

export const origenesReina = {
  propia: 'Propia',
  comprada: 'Comprada',
  enjambre: 'De enjambre',
  desconocido: 'Desconocido',
}

// Código internacional de marcado: el color depende de la última cifra del año.
// Acabados en 1 o 6 → blanco, 2 o 7 → amarillo, 3 o 8 → rojo, 4 o 9 → verde, 5 o 0 → azul
export function colorDelAnio(anio) {
  return ['azul', 'blanco', 'amarillo', 'rojo', 'verde'].at(anio % 5)
}
