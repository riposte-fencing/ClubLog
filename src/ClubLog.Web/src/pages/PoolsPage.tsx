import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { BoutOrder } from '../components/BoutOrder'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EditPoolsDialog } from '../components/EditPoolsDialog'
import { PageHead } from '../components/Header'
import { PoolSheet } from '../components/PoolSheet'
import { useTournament } from '../components/TournamentLayout'
import { activeBouts, boutsLeft, isUnresolvedTie } from '../domain/pools'
import type { Pool } from '../domain/types'

export function PoolsPage() {
  const { tournament, update, fencer } = useTournament()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(false)
  const [reopening, setReopening] = useState(false)

  const { pools } = tournament
  const locked = tournament.bracket !== null
  const asked = Number(params.get('pool')) - 1
  const selected = pools[asked] ? asked : 0
  const pool = pools[selected]!
  const left = pools.reduce((sum, p) => sum + boutsLeft(p), 0)
  const ties = activeBouts(pool).filter(isUnresolvedTie).length

  const changePool = (change: (pool: Pool) => Pool) =>
    update((t) => ({ ...t, pools: t.pools.map((p) => (p.id === pool.id ? change(p) : p)) }))

  const note = locked
    ? 'Locked because the bracket has started.'
    : left === 0
      ? 'All bouts are in.'
      : `${left} ${left === 1 ? 'bout' : 'bouts'} left across ${pools.length === 1 ? 'the pool' : 'all pools'}.`

  return (
    <>
      <PageHead title="Pools" note={note}>
        {locked ? (
          <Button color="inherit" variant="outlined" onClick={() => setReopening(true)}>Reopen pools</Button>
        ) : (
          <>
            <Button color="inherit" onClick={() => setEditing(true)}>Edit pools</Button>
            <Button variant="contained" component={Link} to={`/t/${tournament.id}/seeding`} disabled={left > 0}>
              Review seeding
            </Button>
          </>
        )}
      </PageHead>

      {pools.length > 1 && (
        <ToggleButtonGroup
          exclusive
          size="small"
          aria-label="Pool"
          value={selected}
          onChange={(_, i: number | null) => i !== null && setParams({ pool: String(i + 1) }, { replace: true })}
          sx={{ mb: 3, flexWrap: 'wrap' }}
        >
          {pools.map((p, i) => {
            const remaining = boutsLeft(p)
            return (
              <ToggleButton key={p.id} value={i} sx={{ px: 2, flexDirection: 'column', lineHeight: 1.35 }}>
                Pool {i + 1}
                <Box component="span" sx={{ fontSize: '0.75rem', fontWeight: 400 }}>
                  {remaining === 0 ? 'Done' : `${remaining} left`}
                </Box>
              </ToggleButton>
            )
          })}
        </ToggleButtonGroup>
      )}

      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', columnGap: 6, rowGap: 4 }}>
        <Box sx={{ minWidth: 0, maxWidth: '100%' }}>
          <PoolSheet key={pool.id} pool={pool} locked={locked} drawSeed={tournament.id} fencer={fencer} onChange={changePool} />
          {ties > 0 && (
            <Box role="status" sx={{ mt: 1.5, color: 'warning.main' }}>
              {ties === 1 ? 'One bout is level.' : `${ties} bouts are level.`} Pick the winner in the bout order.
            </Box>
          )}
        </Box>
        <Box sx={{ flex: '1 1 380px', maxWidth: 520, minWidth: 0 }}>
          <Box component="h2" sx={{ typography: 'h2', m: 0, mb: 0.5 }}>Bout order</Box>
          <BoutOrder pool={pool} locked={locked} fencer={fencer} onChange={changePool} />
        </Box>
      </Box>

      {editing && <EditPoolsDialog onClose={() => setEditing(false)} />}
      <ConfirmDialog
        open={reopening}
        title="Reopen pools?"
        body="The bracket and all its scores will be deleted. Pool scores are kept."
        action="Delete bracket"
        onConfirm={() => update((t) => ({ ...t, bracket: null }))}
        onClose={() => setReopening(false)}
      />
    </>
  )
}
