import type { TipoAlimentacion, UnidadAlimentacion } from '../tipos'

// Valores de la base de datos → texto en pantalla (los mismos que los enum de la migración)
export const tiposAlimentacion: Record<TipoAlimentacion, string> = {
  jarabe_1_1: 'Jarabe 1:1',
  jarabe_2_1: 'Jarabe 2:1',
  candy: 'Candy',
  polen: 'Polen',
  otro: 'Otro',
}

export const unidadesAlimentacion: Record<UnidadAlimentacion, string> = {
  kg: 'kg',
  l: 'l',
}
