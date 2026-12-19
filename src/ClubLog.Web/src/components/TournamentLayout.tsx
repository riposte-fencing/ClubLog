import EditOutlined from '@mui/icons-material/EditOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import { useCallback, useMemo, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useOutletContext, useParams } from 'react-router'
import { finalStandings } from '../domain/bracket'
import { poolsFinished } from '../domain/pools'
import type { Fencer, Tournament } from '../domain/types'
import { updateTournament, useStore } from '../store'
import { gutter, Header } from './Header'

interface TournamentContext {
  tournament: Tournament
  update: (change: (t: Tournament) => Tournament) => void
  fencer: (id: string) => Fencer
}

export const useTournament = () => useOutletContext<TournamentContext>()

const STAGES = ['entries', 'pools', 'seeding', 'bracket', 'results'] as const
type Stage = (typeof STAGES)[number]

function isOpen(t: Tournament, stage: Stage): boolean {
  switch (stage) {
    case 'entries':
      return true
    case 'pools':
      return t.pools.length > 0
    case 'seeding':
      return poolsFinished(t.pools)
    case 'bracket':
      return t.bracket !== null
    case 'results':
      return t.bracket !== null && finalStandings(t.bracket) !== null
  }
}

/** The furthest step this tournament has reached. */
export const currentStage = (t: Tournament): Stage => STAGES.findLast((s) => isOpen(t, s))!

export const stageName = (s: Stage) => s[0]!.toUpperCase() + s.slice(1)

export function TournamentLayout() {
  const { id } = useParams()
  const { tournaments } = useStore()
  const tournament = tournaments.find((t) => t.id === id)
  const stage = useLocation().pathname.split('/')[3] as Stage | undefined
  const [renaming, setRenaming] = useState(false)

  const update = useCallback(
    (change: (t: Tournament) => Tournament) => {
      if (id) updateTournament(id, change)
    },
    [id],
  )
  const fencers = tournament?.fencers
  const byId = useMemo(() => new Map(fencers?.map((f) => [f.id, f])), [fencers])

  if (!tournament) return <Navigate to="/" replace />
  if (stage && !isOpen(tournament, stage)) {
    return <Navigate to={`/t/${tournament.id}/${currentStage(tournament)}`} replace />
  }

  const context: TournamentContext = { tournament, update, fencer: (fid) => byId.get(fid)! }
  return (
    <>
      <Header
        below={
          <Tabs
            value={stage ?? false}
            variant="scrollable"
            scrollButtons={false}
            aria-label="Tournament steps"
          >
            {STAGES.map((s) => (
              <Tab
                key={s}
                value={s}
                label={stageName(s)}
                component={Link}
                to={`/t/${tournament.id}/${s}`}
                disabled={!isOpen(tournament, s)}
              />
            ))}
          </Tabs>
        }
      >
        <Box aria-hidden sx={{ color: 'text.secondary' }}>/</Box>
        <Box
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            fontWeight: 600,
          }}
        >
          {tournament.name}
        </Box>
        <Tooltip title="Rename">
          <IconButton aria-label="Rename tournament" size="small" onClick={() => setRenaming(true)} sx={{ ml: -1 }}>
            <EditOutlined sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      </Header>
      <Box component="main" sx={{ ...gutter, pt: 3, pb: 8 }}>
        <Outlet context={context} />
      </Box>
      {renaming && (
        <RenameDialog
          name={tournament.name}
          onClose={() => setRenaming(false)}
          onSave={(name) => update((t) => ({ ...t, name }))}
        />
      )}
    </>
  )
}

function RenameDialog(props: { name: string; onSave: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState(props.name)
  return (
    <Dialog open onClose={props.onClose} maxWidth="xs" fullWidth>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          props.onSave(name.trim())
          props.onClose()
        }}
      >
        <DialogTitle>Rename tournament</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={props.onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!name.trim()}>Rename</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
