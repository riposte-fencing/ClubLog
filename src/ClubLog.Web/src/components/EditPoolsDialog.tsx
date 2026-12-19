import Close from '@mui/icons-material/Close'
import MoreVert from '@mui/icons-material/MoreVert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { useState } from 'react'
import { addFencers, isSameFencer } from '../domain/fencers'
import { isScored, regroupPools } from '../domain/pools'
import { fullName, newId, type Fencer } from '../domain/types'
import { rememberFencers, useStore } from '../store'
import { condensed } from '../theme'
import { ConfirmDialog } from './ConfirmDialog'
import { FencerDialog } from './FencerForm'
import { useTournament } from './TournamentLayout'

const UNASSIGNED = 'unassigned'

/** Works on a draft. Nothing is saved until every fencer has a pool. */
export function EditPoolsDialog({ onClose }: { onClose: () => void }) {
  const { tournament, update } = useTournament()
  const { roster } = useStore()
  const [fencers, setFencers] = useState(tournament.fencers)
  const [columns, setColumns] = useState(() => [
    { id: UNASSIGNED, fencerIds: [] as string[] },
    ...tournament.pools.map((p) => ({ id: p.id, fencerIds: p.fencerIds })),
  ])
  const [adding, setAdding] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const [menu, setMenu] = useState<{ anchor: HTMLElement; fencerId: string; from: string } | null>(null)

  const name = (id: string) => fullName(fencers.find((f) => f.id === id)!)
  const label = (id: string) =>
    id === UNASSIGNED ? 'Unassigned' : `Pool ${columns.findIndex((c) => c.id === id)}`

  const moveTo = (fencerId: string, target: string) =>
    setColumns((cols) =>
      cols.map((c) => {
        if (c.id === target) {
          return c.fencerIds.includes(fencerId) ? c : { ...c, fencerIds: [...c.fencerIds, fencerId] }
        }
        return { ...c, fencerIds: c.fencerIds.filter((f) => f !== fencerId) }
      }),
    )

  const removeFromEvent = (fencerId: string) => {
    setColumns((cols) => cols.map((c) => ({ ...c, fencerIds: c.fencerIds.filter((f) => f !== fencerId) })))
    setFencers((all) => all.filter((f) => f.id !== fencerId))
  }

  const rosters = columns.filter((c) => c.id !== UNASSIGNED)
  const regrouped = regroupPools(tournament.pools, rosters)
  const scored = (pools: typeof regrouped) => pools.flatMap((p) => p.bouts).filter(isScored).length
  const lost = scored(tournament.pools) - scored(regrouped)

  const problem =
    columns[0]!.fencerIds.length > 0
      ? 'Give every unassigned fencer a pool, or remove them from the event.'
      : rosters.some((c) => c.fencerIds.length === 1)
        ? 'A pool needs at least two fencers.'
        : regrouped.length === 0
          ? 'Add at least two fencers to a pool.'
          : null

  const save = () => {
    const known = new Set(tournament.fencers.map((f) => f.id))
    rememberFencers(fencers.filter((f) => !known.has(f.id)))
    update((t) => ({ ...t, fencers, pools: regrouped }))
    onClose()
  }

  return (
    <Dialog open fullScreen onClose={onClose}>
      <DialogTitle>Edit pools</DialogTitle>
      <DialogContent sx={{ display: 'flex', overflowX: 'auto', pb: 0 }}>
        {columns.map((column, i) => (
          <Box
            key={column.id}
            component="section"
            aria-label={label(column.id)}
            onDragOver={(e) => {
              if (!dragging) return
              e.preventDefault()
              setOver(column.id)
            }}
            onDrop={(e) => {
              e.preventDefault()
              if (dragging) moveTo(dragging, column.id)
              setDragging(null)
              setOver(null)
            }}
            sx={{
              flex: '0 0 232px',
              px: 2,
              borderLeft: i === 0 ? 0 : 1,
              borderColor: 'divider',
              pl: i === 0 ? 0 : 2,
              bgcolor: over === column.id ? 'sheet.win' : undefined,
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', height: 36, borderBottom: 2, borderColor: 'sheet.rule' }}>
              <Box component="h2" sx={{ typography: 'h2', m: 0, flex: 1 }}>{label(column.id)}</Box>
              <Box sx={{ color: 'text.secondary' }}>{column.fencerIds.length}</Box>
              {i > 0 && column.fencerIds.length === 0 && (
                <IconButton
                  size="small"
                  aria-label={`Remove ${label(column.id)}`}
                  onClick={() => setColumns((cols) => cols.filter((c) => c.id !== column.id))}
                >
                  <Close fontSize="small" />
                </IconButton>
              )}
            </Box>
            {column.fencerIds.map((id) => (
              <Box
                key={id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = 'move'
                  e.dataTransfer.setData('text/plain', name(id))
                  setDragging(id)
                }}
                onDragEnd={() => {
                  setDragging(null)
                  setOver(null)
                }}
                sx={{
                  ...condensed,
                  display: 'flex',
                  alignItems: 'center',
                  minHeight: 38,
                  borderBottom: 1,
                  borderColor: 'divider',
                  cursor: 'grab',
                  opacity: dragging === id ? 0.4 : 1,
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {name(id)}
                </Box>
                <IconButton
                  size="small"
                  aria-label={`Move ${name(id)}`}
                  onClick={(e) => setMenu({ anchor: e.currentTarget, fencerId: id, from: column.id })}
                >
                  <MoreVert fontSize="small" />
                </IconButton>
              </Box>
            ))}
          </Box>
        ))}
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', borderTop: 1, borderColor: 'divider', pt: 2, gap: 1 }}>
        <Button color="inherit" onClick={() => setAdding(true)}>Add fencer</Button>
        <Button
          color="inherit"
          onClick={() => setColumns((cols) => [...cols, { id: newId(), fencerIds: [] }])}
        >
          Add pool
        </Button>
        <Box role="status" sx={{ flex: '1 1 200px', typography: 'body2', color: 'text.secondary', textAlign: { sm: 'right' } }}>
          {problem}
        </Box>
        <Button color="inherit" onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={problem !== null} onClick={() => (lost > 0 ? setConfirming(true) : save())}>
          Save pools
        </Button>
      </DialogActions>

      <Menu open={menu !== null} anchorEl={menu?.anchor} onClose={() => setMenu(null)}>
        {columns
          .filter((c) => c.id !== menu?.from)
          .map((c) => (
            <MenuItem
              key={c.id}
              onClick={() => {
                if (menu) moveTo(menu.fencerId, c.id)
                setMenu(null)
              }}
            >
              {c.id === UNASSIGNED ? 'Unassign' : `Move to ${label(c.id)}`}
            </MenuItem>
          ))}
        <MenuItem
          onClick={() => {
            if (menu) removeFromEvent(menu.fencerId)
            setMenu(null)
          }}
          sx={{ color: 'error.main' }}
        >
          Remove from event
        </MenuItem>
      </Menu>

      {adding && (
        <FencerDialog
          title="Add fencer"
          action="Add"
          suggestions={roster.filter((r) => !fencers.some((f) => isSameFencer(f, r)))}
          onClose={() => setAdding(false)}
          onSave={(details) => {
            const { fencers: all, added }: { fencers: Fencer[]; added: Fencer[] } = addFencers(fencers, [details])
            if (!added[0]) return `${fullName(details)} is already entered.`
            setFencers(all)
            moveTo(added[0].id, UNASSIGNED)
            return null
          }}
        />
      )}
      <ConfirmDialog
        open={confirming}
        title="Save pools?"
        body={`${lost === 1 ? 'One score' : `${lost} scores`} will be deleted, because those fencers no longer share a pool. All other scores are kept.`}
        action="Save and delete scores"
        onConfirm={save}
        onClose={() => setConfirming(false)}
      />
    </Dialog>
  )
}
