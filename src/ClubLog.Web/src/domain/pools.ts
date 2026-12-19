import boutOrder from './boutOrder.json'
import { newId, type Pool, type PoolBout, type Tournament } from './types'

// ---------------------------------------------------------------- pool sizes

const GOOD_SIZES = [6, 7, 8]

/** Every way to split `count` fencers into the given sizes, each split ascending. */
function partitions(count: number, sizes: number[]): number[][] {
  const results: number[][] = []
  const walk = (remaining: number, current: number[]) => {
    if (remaining === 0) {
      results.push([...current])
      return
    }
    const min = current.at(-1) ?? 0
    for (const size of sizes) {
      if (size < min || size > remaining) continue
      walk(remaining - size, [...current, size])
    }
  }
  walk(count, [])
  return results
}

/**
 * Possible pool layouts, recommended first. Pools of 6 to 8 are preferred; smaller ones are
 * offered only when nothing else fits. Even layouts come before lopsided ones.
 */
export function poolLayouts(count: number): number[][] {
  if (count < 2) return []
  const tiers = [GOOD_SIZES, [...GOOD_SIZES, 5], [...GOOD_SIZES, 5, 4, 3, 2]]
  for (const sizes of tiers) {
    const found = partitions(count, sizes)
    if (found.length === 0) continue
    const uneven = (layout: number[]) => (layout.at(-1)! - layout[0]! > 1 ? 1 : 0)
    return found.sort((a, b) => uneven(a) - uneven(b))
  }
  return []
}

export function describeLayout(sizes: number[]): string {
  const counts = new Map<number, number>()
  for (const size of sizes) counts.set(size, (counts.get(size) ?? 0) + 1)
  return [...counts]
    .sort(([a], [b]) => a - b)
    .map(([size, n]) => `${n} ${n === 1 ? 'pool' : 'pools'} of ${size}`)
    .join(', ')
}

// ---------------------------------------------------------------------- draw

/** Deals fencers out in a snake (A B C C B A ...), passing over pools that are full. */
export function snakeDraw(ids: string[], sizes: number[]): string[][] {
  const pools: string[][] = sizes.map(() => [])
  let next = 0
  for (let pass = 0; next < ids.length; pass++) {
    const order = pools.map((_, i) => (pass % 2 === 0 ? i : pools.length - 1 - i))
    const open = order.filter((i) => pools[i]!.length < sizes[i]!)
    if (open.length === 0) throw new Error('More fencers than places in the pools')
    for (const i of open) {
      if (next < ids.length) pools[i]!.push(ids[next++]!)
    }
  }
  return pools
}

/** Pairs of 1-based positions in the order they are fenced. */
function boutPairs(size: number): [number, number][] {
  const listed = (boutOrder as Record<string, { Left: number; Right: number }[]>)[size]
  if (listed) return listed.map((b) => [b.Left, b.Right])

  // No published order for this size, so rotate round-robin style.
  const ring: (number | null)[] = Array.from({ length: size }, (_, i) => i + 1)
  if (size % 2 === 1) ring.push(null)
  const pairs: [number, number][] = []
  for (let round = 0; round < ring.length - 1; round++) {
    for (let i = 0; i < ring.length / 2; i++) {
      const a = ring[i]
      const b = ring[ring.length - 1 - i]
      if (a && b) pairs.push([a, b])
    }
    ring.splice(1, 0, ring.pop()!)
  }
  return pairs
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

/** Builds a pool's bouts, carrying over the score of any pair found in `previous`. */
export function createBouts(fencerIds: string[], previous: PoolBout[] = []): PoolBout[] {
  const known = new Map(previous.map((b) => [pairKey(b.left, b.right), b]))
  return boutPairs(fencerIds.length).map(([l, r]) => {
    const left = fencerIds[l - 1]!
    const right = fencerIds[r - 1]!
    const old = known.get(pairKey(left, right))
    if (!old) return { id: newId(), left, right, leftScore: null, rightScore: null, tieWinner: null }
    return old.left === left
      ? old
      : { ...old, left, right, leftScore: old.rightScore, rightScore: old.leftScore }
  })
}

export function drawPools(ids: string[], sizes: number[]): Pool[] {
  return snakeDraw(ids, sizes).map((fencerIds) => ({
    id: newId(),
    fencerIds,
    withdrawnIds: [],
    bouts: createBouts(fencerIds),
  }))
}

/** Applies a new set of pool rosters. Scores survive for pairs that still share a pool. */
export function regroupPools(current: Pool[], rosters: { id: string; fencerIds: string[] }[]): Pool[] {
  const bouts = current.flatMap((p) => p.bouts)
  const withdrawn = new Set(current.flatMap((p) => p.withdrawnIds))
  return rosters
    .filter((r) => r.fencerIds.length > 0)
    .map(({ id, fencerIds }) => ({
      id,
      fencerIds,
      withdrawnIds: fencerIds.filter((f) => withdrawn.has(f)),
      bouts: createBouts(fencerIds, bouts),
    }))
}

// ------------------------------------------------------------------- scoring

export const isScored = (b: PoolBout) => b.leftScore !== null && b.rightScore !== null

export const isUnresolvedTie = (b: PoolBout) =>
  isScored(b) && b.leftScore === b.rightScore && b.tieWinner === null

export function boutWinner(b: PoolBout): string | null {
  if (b.leftScore === null || b.rightScore === null) return null
  if (b.leftScore === b.rightScore) return b.tieWinner
  return b.leftScore > b.rightScore ? b.left : b.right
}

export function setScore(pool: Pool, boutId: string, fencerId: string, score: number | null): Pool {
  return {
    ...pool,
    bouts: pool.bouts.map((b) => {
      if (b.id !== boutId) return b
      const side = b.left === fencerId ? 'leftScore' : 'rightScore'
      return b[side] === score ? b : { ...b, [side]: score, tieWinner: null }
    }),
  }
}

export function setTieWinner(pool: Pool, boutId: string, winnerId: string): Pool {
  return {
    ...pool,
    bouts: pool.bouts.map((b) => (b.id === boutId ? { ...b, tieWinner: winnerId } : b)),
  }
}

export function toggleWithdrawn(pool: Pool, fencerId: string): Pool {
  const withdrawnIds = pool.withdrawnIds.includes(fencerId)
    ? pool.withdrawnIds.filter((id) => id !== fencerId)
    : [...pool.withdrawnIds, fencerId]
  return { ...pool, withdrawnIds }
}

/** Bouts that count. A withdrawal annuls all of that fencer's bouts. */
export function activeBouts(pool: Pool): PoolBout[] {
  const out = new Set(pool.withdrawnIds)
  return pool.bouts.filter((b) => !out.has(b.left) && !out.has(b.right))
}

export const boutsLeft = (pool: Pool) =>
  activeBouts(pool).filter((b) => boutWinner(b) === null).length

export const poolsFinished = (pools: Pool[]) =>
  pools.length > 0 && pools.every((p) => boutsLeft(p) === 0)

// ------------------------------------------------------------------- ranking

export interface PoolStats {
  victories: number
  scored: number
  received: number
  indicator: number
  fenced: number
  /** Victories over bouts fenced. */
  ratio: number
}

export function poolStats(pool: Pool, fencerId: string): PoolStats {
  let victories = 0
  let scored = 0
  let received = 0
  let fenced = 0
  for (const b of activeBouts(pool)) {
    if (b.left !== fencerId && b.right !== fencerId) continue
    const winner = boutWinner(b)
    if (winner === null) continue
    fenced++
    if (winner === fencerId) victories++
    scored += (b.left === fencerId ? b.leftScore : b.rightScore) ?? 0
    received += (b.left === fencerId ? b.rightScore : b.leftScore) ?? 0
  }
  return {
    victories,
    scored,
    received,
    indicator: scored - received,
    fenced,
    ratio: fenced === 0 ? 0 : victories / fenced,
  }
}

export interface Ranked {
  fencerId: string
  poolNumber: number
  stats: PoolStats
  place: number
  tied: boolean
}

const compareStats = (a: PoolStats, b: PoolStats) =>
  b.ratio - a.ratio || b.indicator - a.indicator || b.scored - a.scored

/** FNV-1a. Stands in for drawing lots: arbitrary, but the same on every render and reload. */
function lot(text: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  }
  return hash >>> 0
}

/**
 * Ranks by V/M, then indicator, then touches scored. Fencers level on all three share a place,
 * and the order between them is drawn by lot.
 */
export function rankPools(pools: Pool[], drawSeed: string): Ranked[] {
  const rows = pools.flatMap((pool, i) =>
    pool.fencerIds
      .filter((id) => !pool.withdrawnIds.includes(id))
      .map((fencerId) => ({ fencerId, poolNumber: i + 1, stats: poolStats(pool, fencerId) })),
  )
  rows.sort(
    (a, b) =>
      compareStats(a.stats, b.stats) || lot(drawSeed + a.fencerId) - lot(drawSeed + b.fencerId),
  )
  const level = (a?: { stats: PoolStats }, b?: { stats: PoolStats }) =>
    a !== undefined && b !== undefined && compareStats(a.stats, b.stats) === 0
  let place = 0
  return rows.map((row, i) => {
    if (!level(rows[i - 1], row)) place = i + 1
    return { ...row, place, tied: level(rows[i - 1], row) || level(row, rows[i + 1]) }
  })
}

export const seeding = (t: Tournament) => rankPools(t.pools, t.id)

export const placeLabel = (r: { place: number; tied: boolean }) => `${r.tied ? 'T' : ''}${r.place}`
