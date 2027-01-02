import type { EstadoColmena, TipoColmena } from '../tipos'

// Valores de la base de datos → texto en pantalla.
// Los usan la ficha del apiario y el formulario de colmena
export const tiposColmena: Record<TipoColmena, string> = {
  layens: 'Layens',
  langstroth: 'Langstroth',
  dadant: 'Dadant',
  perfeccion: 'Perfección',
  otro: 'Otro',
}

export const estadosColmena: Record<EstadoColmena, string> = {
  activa: 'Activa',
  huerfana: 'Huérfana',
  enjambrada: 'Enjambrada',
  muerta: 'Muerta',
  vendida: 'Vendida',
}
