import type { Bracket, BracketResult } from './types'

export interface BracketSide {
  /** Null while the bout that feeds this side is undecided. */
  fencerId: string | null
  seed: number | null
  bye: boolean
  score: number | null
}

export interface BracketBout {
  key: string
  round: number
  index: number
  top: BracketSide
  bottom: BracketSide
  winnerId: string | null
  /** bye: nothing to fence. waiting: a fencer is undecided. ready: needs a score. */
  status: 'bye' | 'waiting' | 'ready' | 'done'
}

export const boutKey = (round: number, index: number) => `${round}-${index}`

/** Seeds in the order they appear down the page: 1 v 8, 4 v 5, 2 v 7, 3 v 6. */
export function seedOrder(size: number): number[] {
  let order = [1, 2]
  while (order.length < size) {
    const total = order.length * 2 + 1
    order = order.flatMap((seed) => [seed, total - seed])
  }
  return order
}

export function bracketSize(fencers: number): number {
  let size = 2
  while (size < fencers) size *= 2
  return size
}

const open: BracketSide = { fencerId: null, seed: null, bye: false, score: null }

function advancing(bout: BracketBout): BracketSide {
  if (bout.winnerId === null) return open
  const side = bout.top.fencerId === bout.winnerId ? bout.top : bout.bottom
  return { ...side, score: null }
}

function makeBout(
  round: number,
  index: number,
  top: BracketSide,
  bottom: BracketSide,
  results: Record<string, BracketResult>,
): BracketBout {
  const base = { key: boutKey(round, index), round, index, top, bottom }
  if (top.bye || bottom.bye) {
    return { ...base, winnerId: top.bye ? bottom.fencerId : top.fencerId, status: 'bye' }
  }
  if (top.fencerId === null || bottom.fencerId === null) {
    return { ...base, winnerId: null, status: 'waiting' }
  }
  const result = results[base.key]
  // A result only stands while the same two fencers meet. Correcting an earlier bout can
  // change who is here, and then the old score no longer applies.
  if (!result || result.topId !== top.fencerId || result.bottomId !== bottom.fencerId) {
    return { ...base, winnerId: null, status: 'ready' }
  }
  return {
    ...base,
    top: { ...top, score: result.topScore },
    bottom: { ...bottom, score: result.bottomScore },
    winnerId: result.winnerId,
    status: 'done',
  }
}

/** Builds the whole tree, first round first, from the seeds and the recorded results. */
export function deriveRounds({ seeds, results }: Bracket): BracketBout[][] {
  const size = bracketSize(seeds.length)
  const sides = seedOrder(size).map((seed): BracketSide => {
    const fencerId = seeds[seed - 1]
    return fencerId ? { ...open, fencerId, seed } : { ...open, bye: true }
  })
  const rounds: BracketBout[][] = []
  let entrants = sides
  while (entrants.length > 1) {
    const round = rounds.length
    const bouts: BracketBout[] = []
    for (let i = 0; i < entrants.length; i += 2) {
      bouts.push(makeBout(round, i / 2, entrants[i]!, entrants[i + 1]!, results))
    }
    rounds.push(bouts)
    entrants = bouts.map(advancing)
  }
  return rounds
}

const recorded = (bracket: Bracket) =>
  deriveRounds(bracket).flat().filter((b) => b.status === 'done')

/** Records (or with null, clears) a result and drops later ones it makes obsolete. */
export function setResult(bracket: Bracket, key: string, result: BracketResult | null): Bracket {
  const results = { ...bracket.results }
  if (result) results[key] = result
  else delete results[key]
  const valid = new Set(recorded({ ...bracket, results }).map((b) => b.key))
  return {
    ...bracket,
    results: Object.fromEntries(Object.entries(results).filter(([k]) => valid.has(k))),
  }
}

/** How many results from later bouts would be lost by making this change. */
export function resultsLost(bracket: Bracket, key: string, result: BracketResult | null): number {
  const after = setResult(bracket, key, result).results
  return Object.keys(bracket.results).filter((k) => k !== key && !(k in after)).length
}

export function roundName(round: number, totalRounds: number): string {
  const remaining = 2 ** (totalRounds - round)
  if (remaining === 2) return 'Final'
  if (remaining === 4) return 'Semifinals'
  return `Table of ${remaining}`
}

export interface Standing {
  fencerId: string
  seed: number
  place: number
  tied: boolean
}

/**
 * Final places, or null until the final is fenced. Fencers are placed by how far they got and
 * then by seed, except that the two losing semifinalists share third.
 */
export function finalStandings(bracket: Bracket): Standing[] | null {
  const rounds = deriveRounds(bracket)
  const final = rounds.at(-1)?.[0]
  if (!final || final.winnerId === null) return null

  const seedOf = (id: string) => bracket.seeds.indexOf(id) + 1
  const standings: Standing[] = [
    { fencerId: final.winnerId, seed: seedOf(final.winnerId), place: 1, tied: false },
  ]
  for (let r = rounds.length - 1; r >= 0; r--) {
    const losers = rounds[r]!
      .filter((b) => b.status === 'done')
      .map((b) => (b.winnerId === b.top.fencerId ? b.bottom : b.top).fencerId!)
      .sort((a, b) => seedOf(a) - seedOf(b))
    const tied = r === rounds.length - 2 && losers.length === 2
    const first = standings.length + 1
    losers.forEach((fencerId, i) => {
      standings.push({ fencerId, seed: seedOf(fencerId), place: tied ? first : first + i, tied })
    })
  }
  return standings
}
