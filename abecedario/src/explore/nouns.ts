import type { Activity, Brand } from '../shared/types.ts'

export type CollectionId = 'vowels' | 'consonants'
export type LetterCase = 'lower' | 'upper'

export type Preference = {
  readonly letterCase: LetterCase
}

export type NavigateDirection = 'next' | 'previous'

export type NavigateTarget =
  | NavigateDirection
  | { readonly kind: 'card'; readonly id: SoundCardId }

export type SoundCardId = Brand<string, 'SoundCardId'>
export const SoundCardId = (id: string): SoundCardId => id as SoundCardId

export type ExampleWord = {
  readonly word: string
  readonly wordClip: string
  readonly image: string
}

export type SoundCard = {
  readonly id: SoundCardId
  readonly symbol: string
  readonly phonemeClip: string
  readonly examples: readonly [ExampleWord, ...ExampleWord[]]
  readonly color: string
  readonly wash: string
}

export type Collection = {
  readonly id: CollectionId
  readonly label: string
  readonly cards: readonly SoundCard[]
}

export type Session =
  | { readonly screen: 'opening' }
  | {
      readonly screen: 'active'
      readonly activity: Activity
      readonly collectionId: CollectionId
      readonly index: number
      readonly wordIndex: number
      readonly muted: boolean
    }

export type PlaybackEffect =
  | { readonly kind: 'play'; readonly clip: string; readonly clipKind: 'phoneme' | 'word' }
  | { readonly kind: 'stop' }
  | { readonly kind: 'none' }

export type SessionActionResult = {
  readonly session: Session
  readonly effect: PlaybackEffect
}

export const initialSession = (): Session => ({ screen: 'opening' })

export const primaryExampleWord = (card: SoundCard): ExampleWord => card.examples[0]

export const activeExampleWord = (card: SoundCard, wordIndex: number): ExampleWord =>
  card.examples[wordIndex] ?? card.examples[0]

const exampleWord = (word: string, slug = word): ExampleWord => ({
  word,
  wordClip: slug,
  image: slug,
})

const VOWEL_CARDS: readonly SoundCard[] = [
  {
    id: SoundCardId('a'),
    symbol: 'a',
    phonemeClip: 'a',
    examples: [
      exampleWord('abeja'),
      exampleWord('avión', 'avion'),
      exampleWord('árbol', 'arbol'),
      exampleWord('agua'),
      exampleWord('araña', 'arana'),
      exampleWord('arcoíris', 'arcoiris'),
      exampleWord('ardilla'),
      exampleWord('anillo'),
      exampleWord('almohada'),
      exampleWord('aguacate'),
    ],
    color: '#b76b53',
    wash: '#f4e9df',
  },
  {
    id: SoundCardId('e'),
    symbol: 'e',
    phonemeClip: 'e',
    examples: [
      exampleWord('elefante'),
      exampleWord('estrella'),
      exampleWord('erizo'),
      exampleWord('escoba'),
      exampleWord('espejo'),
      exampleWord('escalera'),
      exampleWord('esponja'),
      exampleWord('elote'),
      exampleWord('empanada'),
      exampleWord('escuela'),
    ],
    color: '#8a9161',
    wash: '#eceddf',
  },
  {
    id: SoundCardId('i'),
    symbol: 'i',
    phonemeClip: 'i',
    examples: [
      exampleWord('iglú', 'iglu'),
      exampleWord('isla'),
      exampleWord('imán', 'iman'),
      exampleWord('iguana'),
      exampleWord('insecto'),
      exampleWord('iglesia'),
      exampleWord('invierno'),
      exampleWord('idea'),
    ],
    color: '#b38b4a',
    wash: '#f6efdc',
  },
  {
    id: SoundCardId('o'),
    symbol: 'o',
    phonemeClip: 'o',
    examples: [
      exampleWord('oso'),
      exampleWord('ojo'),
      exampleWord('oreja'),
      exampleWord('oveja'),
      exampleWord('ola'),
      exampleWord('olla'),
      exampleWord('oruga'),
      exampleWord('orca'),
      exampleWord('ocho'),
      exampleWord('orangután', 'orangutan'),
    ],
    color: '#7d95a2',
    wash: '#e8eef0',
  },
  {
    id: SoundCardId('u'),
    symbol: 'u',
    phonemeClip: 'u',
    examples: [
      exampleWord('uvas'),
      exampleWord('unicornio'),
      exampleWord('uña', 'una'),
      exampleWord('uno'),
      exampleWord('universo'),
      exampleWord('ukelele'),
    ],
    color: '#a1849c',
    wash: '#f0e8ee',
  },
]

const CONSONANT_CARDS: readonly SoundCard[] = [
  {
    id: SoundCardId('m'),
    symbol: 'm',
    phonemeClip: 'm',
    examples: [
      exampleWord('manzana'),
      exampleWord('mano'),
      exampleWord('mariposa'),
      exampleWord('mesa'),
      exampleWord('mono'),
      exampleWord('montaña', 'montana'),
      exampleWord('mamá', 'mama'),
      exampleWord('miel'),
      exampleWord('maíz', 'maiz'),
      exampleWord('mochila'),
    ],
    color: '#b76b53',
    wash: '#f4e9df',
  },
  {
    id: SoundCardId('p'),
    symbol: 'p',
    phonemeClip: 'p',
    examples: [
      exampleWord('pato'),
      exampleWord('perro'),
      exampleWord('pez'),
      exampleWord('pelota'),
      exampleWord('pera'),
      exampleWord('piña', 'pina'),
      exampleWord('pulpo'),
      exampleWord('puerta'),
      exampleWord('pan'),
      exampleWord('papá', 'papa'),
    ],
    color: '#b38b4a',
    wash: '#f6efdc',
  },
  {
    id: SoundCardId('s'),
    symbol: 's',
    phonemeClip: 's',
    examples: [
      exampleWord('sol'),
      exampleWord('sapo'),
      exampleWord('silla'),
      exampleWord('sandía', 'sandia'),
      exampleWord('sombrero'),
      exampleWord('sopa'),
      exampleWord('serpiente'),
      exampleWord('sofá', 'sofa'),
      exampleWord('sirena'),
      exampleWord('sartén', 'sarten'),
    ],
    color: '#8a9161',
    wash: '#eceddf',
  },
  {
    id: SoundCardId('l'),
    symbol: 'l',
    phonemeClip: 'l',
    examples: [
      exampleWord('luna'),
      exampleWord('león', 'leon'),
      exampleWord('libro'),
      exampleWord('lápiz', 'lapiz'),
      exampleWord('limón', 'limon'),
      exampleWord('leche'),
      exampleWord('lobo'),
      exampleWord('loro'),
      exampleWord('lámpara', 'lampara'),
      exampleWord('lentes'),
    ],
    color: '#7d95a2',
    wash: '#e8eef0',
  },
]

/**
 * Staged Spanish alphabet collections (D50, D51): Collections 1–2 ship now; Collections 3–6
 * (t d n f b · c g r j ñ · v z ch ll qu · y k w x h) ship incrementally as complete human
 * recordings and SVG illustrations are ready (D41, I2).
 */
export const SOUND_CARDS: readonly SoundCard[] = [...VOWEL_CARDS, ...CONSONANT_CARDS]

export const COLLECTION_IDS: readonly CollectionId[] = ['vowels', 'consonants']

const COLLECTIONS: Readonly<Record<CollectionId, Collection>> = {
  vowels: { id: 'vowels', label: 'Las vocales', cards: VOWEL_CARDS },
  consonants: { id: 'consonants', label: 'Primeras consonantes', cards: CONSONANT_CARDS },
}

export const getCollection = (id: CollectionId): Collection => COLLECTIONS[id]
