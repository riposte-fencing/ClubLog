import { describe, expect, it } from 'vitest'
import { boutKey, deriveRounds, finalStandings, resultsLost, seedOrder, setResult } from './bracket'
import { addFencers, emptyFencer, parseFencerCsv } from './fencers'
import * as P from './pools'
import type { Bracket, Pool } from './types'

const ids = (n: number) => Array.from({ length: n }, (_, i) => `f${i + 1}`)

function poolOf(n: number): Pool {
  return P.drawPools(ids(n), [n])[0]!
}

function score(pool: Pool, a: string, b: string, sa: number | null, sb: number | null): Pool {
  const bout = pool.bouts.find((x) => [x.left, x.right].includes(a) && [x.left, x.right].includes(b))!
  return P.setScore(P.setScore(pool, bout.id, a, sa), bout.id, b, sb)
}

describe('pool layouts', () => {
  it('recommends even pools of 6 to 8', () => {
    expect(P.poolLayouts(14)[0]).toEqual([7, 7])
    expect(P.poolLayouts(13)[0]).toEqual([6, 7])
    expect(P.poolLayouts(24)[0]).toEqual([6, 6, 6, 6])
  })
  it('falls back to smaller pools only when needed', () => {
    expect(P.poolLayouts(11)[0]).toEqual([5, 6])
    expect(P.poolLayouts(9)[0]).toEqual([4, 5])
    expect(P.poolLayouts(3)).toEqual([[3]])
    expect(P.poolLayouts(1)).toEqual([])
  })
  it('always accounts for every fencer', () => {
    for (let n = 2; n <= 100; n++) {
      const layouts = P.poolLayouts(n)
      expect(layouts.length).toBeGreaterThan(0)
      for (const l of layouts) expect(l.reduce((a, b) => a + b)).toBe(n)
    }
  })
  it('describes a layout', () => {
    expect(P.describeLayout([6, 7, 7])).toBe('1 pool of 6, 2 pools of 7')
  })
})

describe('pool draw', () => {
  it('snakes', () => {
    expect(P.snakeDraw(ids(6), [3, 3])).toEqual([['f1', 'f4', 'f5'], ['f2', 'f3', 'f6']])
  })
  it('honours uneven sizes', () => {
    expect(P.snakeDraw(ids(14), [6, 8]).map((p) => p.length)).toEqual([6, 8])
    expect(P.snakeDraw(ids(11), [3, 4, 4]).map((p) => p.length)).toEqual([3, 4, 4])
  })
  it('pairs everyone exactly once at any size', () => {
    for (let n = 2; n <= 12; n++) {
      const pairs = poolOf(n).bouts.map((b) => [b.left, b.right].sort().join())
      expect(new Set(pairs).size).toBe((n * (n - 1)) / 2)
      expect(pairs.length).toBe((n * (n - 1)) / 2)
    }
  })
})

describe('pool scoring', () => {
  it('has no winner while one score is missing', () => {
    const pool = score(poolOf(2), 'f1', 'f2', 5, null)
    expect(P.boutWinner(pool.bouts[0]!)).toBeNull()
    expect(P.poolsFinished([pool])).toBe(false)
    expect(P.poolStats(pool, 'f1').scored).toBe(0)
  })
  it('counts the touches of a bout won on priority', () => {
    let pool = score(poolOf(2), 'f1', 'f2', 4, 4)
    expect(P.isUnresolvedTie(pool.bouts[0]!)).toBe(true)
    pool = P.setTieWinner(pool, pool.bouts[0]!.id, 'f2')
    expect(P.poolStats(pool, 'f2')).toMatchObject({ victories: 1, scored: 4, received: 4 })
    expect(P.poolStats(pool, 'f1')).toMatchObject({ victories: 0, scored: 4, received: 4 })
    pool = score(pool, 'f1', 'f2', 3, 4)
    expect(pool.bouts[0]!.tieWinner).toBeNull()
  })
  it('annuls the bouts of a withdrawn fencer', () => {
    let pool = score(poolOf(3), 'f1', 'f2', 5, 1)
    pool = score(pool, 'f1', 'f3', 5, 0)
    pool = P.toggleWithdrawn(pool, 'f3')
    expect(P.poolsFinished([pool])).toBe(true)
    expect(P.poolStats(pool, 'f1')).toMatchObject({ victories: 1, scored: 5, fenced: 1 })
    expect(P.rankPools([pool], 'x').map((r) => r.fencerId)).toEqual(['f1', 'f2'])
    expect(P.poolsFinished([P.toggleWithdrawn(pool, 'f3')])).toBe(false)
  })
  it('gives level fencers the same place and a stable order', () => {
    let pool = poolOf(3)
    pool = score(pool, 'f1', 'f2', 5, 3)
    pool = score(pool, 'f2', 'f3', 5, 3)
    pool = score(pool, 'f3', 'f1', 5, 3)
    const ranked = P.rankPools([pool], 'event')
    expect(ranked.map(P.placeLabel)).toEqual(['T1', 'T1', 'T1'])
    expect(P.rankPools([pool], 'event')).toEqual(ranked)
  })
})

describe('editing pools', () => {
  it('keeps scores for pairs that stay together, whichever side they land on', () => {
    const before = score(score(poolOf(5), 'f1', 'f2', 5, 2), 'f1', 'f5', 5, 4)
    const [after] = P.regroupPools([before], [
      { id: before.id, fencerIds: ['f2', 'f1', 'f3', 'f4'] },
      { id: 'empty', fencerIds: [] },
    ])
    expect(P.poolStats(after!, 'f1')).toMatchObject({ victories: 1, scored: 5, received: 2 })
    expect(after!.bouts.filter(P.isScored)).toHaveLength(1)
  })
})

describe('bracket', () => {
  const play = (b: Bracket, round: number, index: number, winner: 'top' | 'bottom') => {
    const { top, bottom } = deriveRounds(b)[round]![index]!
    return setResult(b, boutKey(round, index), {
      topId: top.fencerId!,
      bottomId: bottom.fencerId!,
      topScore: winner === 'top' ? 15 : 9,
      bottomScore: winner === 'top' ? 9 : 15,
      winnerId: (winner === 'top' ? top : bottom).fencerId!,
    })
  }
  const start = (n: number): Bracket => ({ seeds: ids(n), results: {} })

  it('places seeds so 1 and 2 can only meet in the final', () => {
    expect(seedOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6])
  })
  it('passes byes through', () => {
    const rounds = deriveRounds(start(6))
    expect(rounds[0]!.map((b) => b.status)).toEqual(['bye', 'ready', 'bye', 'ready'])
    expect(rounds[1]![0]!.top.fencerId).toBe('f1')
  })
  it('never pairs two byes', () => {
    for (let n = 2; n <= 200; n++) {
      expect(deriveRounds(start(n))[0]!.some((b) => b.top.bye && b.bottom.bye)).toBe(false)
    }
  })
  it('drops every later result that depended on a corrected bout', () => {
    let b = start(8)
    for (let i = 0; i < 4; i++) b = play(b, 0, i, 'top')
    b = play(play(b, 1, 0, 'top'), 1, 1, 'top')
    b = play(b, 2, 0, 'top')
    const { top, bottom } = deriveRounds(b)[0]![0]!
    const upset = {
      topId: top.fencerId!, bottomId: bottom.fencerId!, topScore: 14, bottomScore: 15,
      winnerId: bottom.fencerId!,
    }
    expect(resultsLost(b, '0-0', upset)).toBe(2)
    b = setResult(b, '0-0', upset)
    const rounds = deriveRounds(b)
    expect(rounds[1]![0]).toMatchObject({ status: 'ready', top: { fencerId: 'f8' } })
    expect(rounds[2]![0]!.status).toBe('waiting')
    expect(rounds[1]![1]!.status).toBe('done')
    expect(Object.keys(b.results)).not.toContain('2-0')
  })
  it('keeps later results when only the score is corrected', () => {
    let b = start(4)
    b = play(play(play(b, 0, 0, 'top'), 0, 1, 'top'), 1, 0, 'bottom')
    expect(resultsLost(b, '0-0', { ...b.results['0-0']!, bottomScore: 14 })).toBe(0)
  })
  it('produces final standings with a shared third', () => {
    let b = start(6)
    expect(finalStandings(b)).toBeNull()
    b = play(play(b, 0, 1, 'top'), 0, 3, 'top')
    b = play(play(b, 1, 0, 'top'), 1, 1, 'top')
    b = play(b, 2, 0, 'bottom')
    expect(finalStandings(b)!.map((s) => [P.placeLabel(s), s.fencerId])).toEqual([
      ['1', 'f2'], ['2', 'f1'], ['T3', 'f3'], ['T3', 'f4'], ['5', 'f5'], ['6', 'f6'],
    ])
  })
})

describe('fencers', () => {
  it('reads the same CSV headers as before, in any case or order', () => {
    const csv = '\uFEFFClub,Last Name,first_name,Épée\n"Salle A, North",Ito,Mei,a25\n,,\n,Solo,,\n'
    expect(parseFencerCsv(csv)).toEqual({
      fencers: [{ ...emptyFencer('Salle A, North'), firstName: 'Mei', lastName: 'Ito', epee: 'a25' }],
      skipped: 1,
      missingColumns: [],
    })
  })
  it('reports missing name columns', () => {
    expect(parseFencerCsv('name,club\nMei Ito,A').missingColumns).toEqual(['first name', 'last name'])
  })
  it('skips duplicates and fills defaults', () => {
    const mei = { ...emptyFencer(), firstName: 'Mei', lastName: 'Ito' }
    const { added } = addFencers([], [mei, { ...mei, firstName: ' mei ' }])
    expect(added).toHaveLength(1)
    expect(added[0]).toMatchObject({ club: 'Unattached', epee: 'U' })
  })
})
