export interface Fencer {
  id: string
  firstName: string
  lastName: string
  club: string
  epee: string
  foil: string
  saber: string
}

export type FencerDetails = Omit<Fencer, 'id'>

export interface PoolBout {
  id: string
  left: string
  right: string
  leftScore: number | null
  rightScore: number | null
  /** Who won on priority. Only meaningful when the scores are level. */
  tieWinner: string | null
}

export interface Pool {
  id: string
  fencerIds: string[]
  withdrawnIds: string[]
  /** In fencing order. */
  bouts: PoolBout[]
}

export interface BracketResult {
  topId: string
  bottomId: string
  topScore: number
  bottomScore: number
  winnerId: string
}

export interface Bracket {
  /** Fencer ids, best seed first. */
  seeds: string[]
  /** Keyed by `boutKey(round, index)`. Everything else about the tree is derived. */
  results: Record<string, BracketResult>
}

export interface Tournament {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  /** In seed order for the pool draw, strongest first. */
  fencers: Fencer[]
  pools: Pool[]
  bracket: Bracket | null
}

export const fullName = (f: Pick<Fencer, 'firstName' | 'lastName'>) =>
  `${f.firstName} ${f.lastName}`.trim()

export const newId = () => crypto.randomUUID()
