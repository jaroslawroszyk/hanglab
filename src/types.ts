export interface FinisherItem {
  label: string
  seconds: number
}

export interface Protocol {
  id: string
  name: string
  description?: string
  builtIn?: boolean
  /** czas przygotowania przed pierwszym zwisem [s] */
  prepTime: number
  /** czas zwisu [s] */
  hangTime: number
  /** przerwa między powtórzeniami [s] */
  restTime: number
  /** liczba powtórzeń w serii */
  reps: number
  /** liczba serii */
  sets: number
  /** przerwa między seriami [s] */
  setRest: number
  /** opcjonalne nazwy serii (np. chwyty) */
  setNames?: string[]
  /** etykieta fazy pracy, domyślnie "ZWIS" */
  hangLabel?: string
  /** dodatkowe bloki na koniec (np. mobilizacja) */
  finisher?: FinisherItem[]
}

export interface SessionRecord {
  id: string
  date: string
  protocolId: string
  protocolName: string
  durationSec: number
  completed: boolean
  hangsDone: number
  hangsTotal: number
}

export type KnowledgeCategory = 'Badania' | 'Książki' | 'Regeneracja' | 'Trening'

export interface KnowledgeEntry {
  id: string
  category: KnowledgeCategory
  title: string
  source: string
  url?: string
  tldr: string
  tip: string
}

export interface Settings {
  sound: boolean
  vibration: boolean
}
