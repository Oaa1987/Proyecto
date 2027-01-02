// Forma de los datos que devuelve la API, copiada de los Resources de Laravel (backend/app/Http/Resources).
// Si cambia un Resource o una migración, hay que cambiarlo también aquí.
// Las fechas llegan como texto 'AAAA-MM-DD' (toDateString()).

/** Un apiario y la colmena tal como vienen dentro de otros datos: solo lo que se carga para el enlace */
export interface ApiarioBreve {
  id: number
  nombre: string
}

export interface ColmenaBreve {
  id: number
  codigo: string
}

/** Colmena con su apiario: "S-01 · Apiario do Souto" en dictadas y tareas */
export interface ColmenaConApiario extends ColmenaBreve {
  apiario: ApiarioBreve
}

export interface Apiario {
  id: number
  nombre: string
  ubicacion: string | null
  descripcion: string | null
  /** Solo en la lista (withCount) */
  colmenas_count?: number
  /** Solo en la ficha del apiario */
  colmenas?: Colmena[]
}

export type TipoColmena = 'layens' | 'langstroth' | 'dadant' | 'perfeccion' | 'otro'
export type EstadoColmena = 'activa' | 'huerfana' | 'enjambrada' | 'muerta' | 'vendida'

export interface Colmena {
  id: number
  codigo: string
  tipo: TipoColmena
  estado: EstadoColmena
  fecha_alta: string | null
  notas: string | null
  // Solo cuando el backend las carga (whenLoaded)
  apiario?: ApiarioBreve
  revisiones?: Revision[]
  tratamientos?: Tratamiento[]
  alimentaciones?: Alimentacion[]
  reinas?: Reina[]
}

export type NivelVarroa = 'nulo' | 'bajo' | 'medio' | 'alto'
export type Temperamento = 'tranquila' | 'normal' | 'agresiva'
export type EstadoGeneral = 'bueno' | 'regular' | 'malo'

export interface Revision {
  id: number
  fecha: string
  reina_vista: boolean
  hay_puesta: boolean
  cuadros_cria: number | null
  cuadros_miel: number | null
  nivel_varroa: NivelVarroa | null
  temperamento: Temperamento | null
  estado_general: EstadoGeneral
  observaciones: string | null
  /** Solo en la lista de revisiones dictadas */
  colmena?: ColmenaConApiario
}

export type MotivoTratamiento = 'varroa' | 'nosemosis' | 'loque' | 'otro'

export interface Tratamiento {
  id: number
  producto: string
  materia_activa: string | null
  motivo: MotivoTratamiento
  dosis: string | null
  fecha_inicio: string
  /** null = tratamiento en curso */
  fecha_fin: string | null
  observaciones: string | null
  /** Solo en el registro de tratamientos del apiario */
  colmena?: ColmenaBreve
}

export type TipoAlimentacion = 'jarabe_1_1' | 'jarabe_2_1' | 'candy' | 'polen' | 'otro'
export type UnidadAlimentacion = 'kg' | 'l'

export interface Alimentacion {
  id: number
  fecha: string
  tipo: TipoAlimentacion
  /** Texto con dos decimales ("2.50") por el cast decimal:2, no un número */
  cantidad: string
  unidad: UnidadAlimentacion
  observaciones: string | null
}

export type ColorMarca = 'blanco' | 'amarillo' | 'rojo' | 'verde' | 'azul'
export type OrigenReina = 'propia' | 'comprada' | 'enjambre' | 'desconocido'

export interface Reina {
  id: number
  anio_nacimiento: number | null
  marcada: boolean
  color_marca: ColorMarca | null
  origen: OrigenReina
  activa: boolean
  fecha_retirada: string | null
  created_at: string
}

export interface Tarea {
  id: number
  titulo: string
  detalle: string | null
  /** null = cuando se pueda */
  fecha: string | null
  hecha: boolean
  /** null si la tarea no es de ninguna colmena */
  colmena?: ColmenaConApiario | null
}

export type GrupoMaterial = 'colmenar' | 'envasado' | 'producto'

export interface Material {
  id: number
  grupo: GrupoMaterial
  nombre: string
  medida: string | null
  cantidad: number
  /** null = nunca avisa de «Queda poco» */
  minimo: number | null
  /** Euros por unidad, como texto con 2 decimales («0.35») */
  precio: string | null
  proveedor: string | null
  notas: string | null
}

/** Un cambio de cantidad del historial de un material (GET /materiales/{id}/movimientos) */
export interface MovimientoMaterial {
  id: number
  /** Con signo: +5 entró, -2 salió */
  cambio: number
  cantidad_final: number
  motivo: 'alta' | 'ajuste' | 'envasado' | 'edicion'
  fecha: string
}

export type NivelAlerta = 'alta' | 'media' | 'baja'

/** Una alerta del panel (AlertaController, que no usa Resource: es un array) */
export interface Alerta {
  tipo: string
  nivel: NivelAlerta
  /** null en las que no son de una colmena (tareas, límites de la cuenta) */
  apiario: string | null
  colmena: string | null
  texto: string
  enlace: string
}

/** El modelo User tal cual (sin password ni remember_token, que están en $hidden) */
export interface Usuario {
  id: number
  name: string
  email: string
  email_verified_at: string | null
  rol: 'apicultor' | 'admin'
  plan: 'gratis' | 'premium'
  usos_ia: number
  /** null en premium: sin límite */
  usos_ia_restantes: number | null
  tareas_automaticas: boolean
  /** Correo de los lunes con el material de la Base que se acaba */
  avisos_base: boolean
  created_at: string
  updated_at: string
  // Solo en GET /user (loadCount): los contadores de la cuenta gratis
  apiarios_count?: number
  colmenas_count?: number
}
