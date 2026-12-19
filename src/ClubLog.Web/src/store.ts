import { useSyncExternalStore } from 'react'
import { addFencers, isSameFencer } from './domain/fencers'
import { newId, type Fencer, type FencerDetails, type Tournament } from './domain/types'

const KEY = 'clublog.v1'

interface Data {
  tournaments: Tournament[]
  /** Everyone ever entered on this device, offered as suggestions. */
  roster: Fencer[]
}

interface Snapshot extends Data {
  /** Set when the browser refused to save, so the user can be told. */
  saveFailed: boolean
}

function load(): Data {
  const empty: Data = { tournaments: [], roster: [] }
  const raw = localStorage.getItem(KEY)
  if (!raw) return empty
  try {
    const data = JSON.parse(raw) as Partial<Data>
    if (!Array.isArray(data.tournaments) || !Array.isArray(data.roster)) throw new Error('bad shape')
    return { tournaments: data.tournaments, roster: data.roster }
  } catch {
    // Keep the unreadable copy: the next save would otherwise overwrite it.
    localStorage.setItem(`${KEY}.unreadable`, raw)
    return empty
  }
}

let snapshot: Snapshot = { ...load(), saveFailed: false }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function commit(data: Data) {
  let saveFailed = false
  try {
    localStorage.setItem(KEY, JSON.stringify({ tournaments: data.tournaments, roster: data.roster }))
  } catch {
    saveFailed = true
  }
  snapshot = { ...data, saveFailed }
  emit()
}

// Another tab saved: pick up its version rather than overwriting it later.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY && e.key !== null) return
  snapshot = { ...load(), saveFailed: false }
  emit()
})

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useStore = () => useSyncExternalStore(subscribe, () => snapshot)

export function createTournament(name: string): Tournament {
  const now = new Date().toISOString()
  const tournament: Tournament = {
    id: newId(),
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
    fencers: [],
    pools: [],
    bracket: null,
  }
  commit({ ...snapshot, tournaments: [tournament, ...snapshot.tournaments] })
  return tournament
}

export function updateTournament(id: string, change: (t: Tournament) => Tournament) {
  commit({
    ...snapshot,
    tournaments: snapshot.tournaments.map((t) =>
      t.id === id ? { ...change(t), updatedAt: new Date().toISOString() } : t,
    ),
  })
}

export function deleteTournament(id: string) {
  commit({ ...snapshot, tournaments: snapshot.tournaments.filter((t) => t.id !== id) })
}

export function rememberFencers(fencers: FencerDetails[]) {
  // The latest details win, so a changed rating is what gets suggested next time.
  const kept = snapshot.roster.filter((old) => !fencers.some((f) => isSameFencer(f, old)))
  commit({ ...snapshot, roster: addFencers(kept, fencers).fencers })
}
