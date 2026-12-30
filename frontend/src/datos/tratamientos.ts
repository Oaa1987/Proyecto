import type { MotivoTratamiento } from '../tipos'

// Valores de la base de datos → texto en pantalla (los mismos que el enum de la migración)
export const motivosTratamiento: Record<MotivoTratamiento, string> = {
  varroa: 'Varroa',
  nosemosis: 'Nosemosis',
  loque: 'Loque',
  otro: 'Otro',
}
