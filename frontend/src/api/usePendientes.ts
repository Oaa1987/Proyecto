import { useSyncExternalStore } from 'react'
import { alCambiarCola, registrosDeCola, textoDeCola } from './cola'

// Lo que el usuario ha anotado sin conexión y sigue en la cola. El componente se repinta cuando la cola cambia:
// useSyncExternalStore es la forma de React de leer datos que viven fuera de él (aquí, en localStorage).
// Se compara el texto guardado y no la lista: una lista recién leída siempre sería distinta de la anterior
export function usePendientes(userId: number) {
  return registrosDeCola(useSyncExternalStore(alCambiarCola, () => textoDeCola(userId)))
}
