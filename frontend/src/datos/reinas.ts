import type { ColorMarca, OrigenReina } from '../tipos'

// Valores de la BD → texto de la interfaz (los mismos que los enum de la migración de reinas)
export const coloresMarca: Record<ColorMarca, string> = {
  blanco: 'Blanco',
  amarillo: 'Amarillo',
  rojo: 'Rojo',
  verde: 'Verde',
  azul: 'Azul',
}

export const origenesReina: Record<OrigenReina, string> = {
  propia: 'Propia',
  comprada: 'Comprada',
  enjambre: 'De enjambre',
  desconocido: 'Desconocido',
}

// Código internacional de marcado: el color depende de la última cifra del año.
// Acabados en 1 o 6 → blanco, 2 o 7 → amarillo, 3 o 8 → rojo, 4 o 9 → verde, 5 o 0 → azul
const coloresPorCifra: ColorMarca[] = ['azul', 'blanco', 'amarillo', 'rojo', 'verde']

export function colorDelAnio(anio: number): ColorMarca {
  return coloresPorCifra[anio % 5]
}
