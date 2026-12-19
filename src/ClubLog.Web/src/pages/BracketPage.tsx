import Button from '@mui/material/Button'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { PageHead } from '../components/Header'
import { ResultDialog } from '../components/ResultDialog'
import { Tableau } from '../components/Tableau'
import { useTournament } from '../components/TournamentLayout'
import { deriveRounds, roundName, setResult, type BracketBout } from '../domain/bracket'

export function BracketPage() {
  const { tournament, update, fencer } = useTournament()
  const bracket = tournament.bracket!
  const rounds = useMemo(() => deriveRounds(bracket), [bracket])
  const [selected, setSelected] = useState<BracketBout | null>(null)

  const bouts = rounds.flat()
  const left = bouts.filter((b) => b.status === 'ready' || b.status === 'waiting').length

  return (
    <>
      <PageHead
        title="Bracket"
        note={left === 0 ? 'All bouts are in.' : `${left} ${left === 1 ? 'bout' : 'bouts'} left.`}
      >
        <Button variant="contained" component={Link} to={`/t/${tournament.id}/results`} disabled={left > 0}>
          Final results
        </Button>
      </PageHead>
      <Tableau rounds={rounds} fencer={fencer} onSelect={setSelected} />
      {selected && (
        <ResultDialog
          key={selected.key}
          bout={selected}
          bracket={bracket}
          title={roundName(selected.round, rounds.length)}
          fencer={fencer}
          onClose={() => setSelected(null)}
          onSave={(result) =>
            update((t) => (t.bracket ? { ...t, bracket: setResult(t.bracket, selected.key, result) } : t))
          }
        />
      )}
    </>
  )
}
