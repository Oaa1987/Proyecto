import type { GrupoMaterial } from '../tipos'

// Grupos del inventario de la Base. La clave es el valor de la base de datos.
// nombres y medidas son solo sugerencias: el usuario puede escribir lo que quiera
export const gruposMaterial: Record<GrupoMaterial, { titulo: string; nombres: string[]; medidas: string[] }> =
  {
    colmenar: {
      titulo: 'Colmenar',
      nombres: ['Láminas de cera', 'Cuadros', 'Colmenas', 'Núcleos', 'Alzas'],
      medidas: ['Layens', 'Langstroth', 'Dadant'],
    },
    envasado: {
      titulo: 'Envasado',
      nombres: ['Botes de cristal', 'Tapas', 'Etiquetas'],
      medidas: ['250 g', '500 g', '1 kg'],
    },
  }
