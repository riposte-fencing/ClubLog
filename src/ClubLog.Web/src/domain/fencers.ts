import Papa from 'papaparse'
import { newId, type Fencer, type FencerDetails } from './types'

export const emptyFencer = (club = ''): FencerDetails => ({
  firstName: '',
  lastName: '',
  club,
  epee: '',
  foil: '',
  saber: '',
})

/** Trims everything and fills in the defaults for a blank club or rating. */
export function cleanDetails(d: FencerDetails): FencerDetails {
  const rating = (r: string) => r.trim().toUpperCase() || 'U'
  return {
    firstName: d.firstName.trim(),
    lastName: d.lastName.trim(),
    club: d.club.trim() || 'Unattached',
    epee: rating(d.epee),
    foil: rating(d.foil),
    saber: rating(d.saber),
  }
}

export const hasName = (d: FencerDetails) => Boolean(d.firstName.trim() && d.lastName.trim())

const identity = (f: FencerDetails) =>
  [f.firstName, f.lastName, f.club].map((s) => s.trim().toLowerCase()).join('|')

export const isSameFencer = (a: FencerDetails, b: FencerDetails) => identity(a) === identity(b)

/** Adds fencers that are not already present, matching on name and club. */
export function addFencers(existing: Fencer[], incoming: FencerDetails[]) {
  const seen = new Set(existing.map(identity))
  const added: Fencer[] = []
  for (const raw of incoming) {
    const details = cleanDetails(raw)
    if (seen.has(identity(details))) continue
    seen.add(identity(details))
    added.push({ ...details, id: newId() })
  }
  return { fencers: [...existing, ...added], added }
}

const CSV_COLUMNS: Record<string, keyof FencerDetails> = {
  firstname: 'firstName',
  first: 'firstName',
  lastname: 'lastName',
  last: 'lastName',
  clubname: 'club',
  club: 'club',
  epee: 'epee',
  foil: 'foil',
  saber: 'saber',
  sabre: 'saber',
}

export interface CsvImport {
  fencers: FencerDetails[]
  /** Rows without both a first and last name. */
  skipped: number
  missingColumns: string[]
}

export function parseFencerCsv(text: string): CsvImport {
  const normalise = (h: string) => h.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '')
  const { data, meta } = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: 'greedy',
  })
  const columns = (meta.fields ?? []).flatMap((header) => {
    const key = CSV_COLUMNS[normalise(header)]
    return key ? [{ header, key }] : []
  })
  const missingColumns = (['firstName', 'lastName'] as const)
    .filter((key) => !columns.some((c) => c.key === key))
    .map((key) => (key === 'firstName' ? 'first name' : 'last name'))
  if (missingColumns.length > 0) return { fencers: [], skipped: 0, missingColumns }

  const rows = data.map((row) => {
    const details = emptyFencer()
    for (const { header, key } of columns) details[key] = row[header] ?? ''
    return details
  })
  const fencers = rows.filter(hasName)
  return { fencers, skipped: rows.length - fencers.length, missingColumns: [] }
}
