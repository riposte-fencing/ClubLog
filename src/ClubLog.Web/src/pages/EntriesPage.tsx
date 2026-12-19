import Close from '@mui/icons-material/Close'
import DragIndicator from '@mui/icons-material/DragIndicator'
import EditOutlined from '@mui/icons-material/EditOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Snackbar from '@mui/material/Snackbar'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { useRef, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router'
import { DrawPoolsDialog } from '../components/DrawPoolsDialog'
import { FencerDialog, FencerEntry } from '../components/FencerForm'
import { PageHead } from '../components/Header'
import { useTournament } from '../components/TournamentLayout'
import { addFencers, cleanDetails, isSameFencer, parseFencerCsv } from '../domain/fencers'
import { drawPools } from '../domain/pools'
import { fullName, type Fencer } from '../domain/types'
import { rememberFencers, useStore } from '../store'
import { numeric } from '../theme'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function EntriesPage() {
  const { tournament, update } = useTournament()
  const { roster } = useStore()
  const navigate = useNavigate()
  const { fencers } = tournament
  const drawn = tournament.pools.length > 0

  const [drawing, setDrawing] = useState(false)
  const [editing, setEditing] = useState<Fencer | null>(null)
  const [message, setMessage] = useState<{ text: string; undo?: () => void } | null>(null)
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const move = (from: number, to: number) =>
    update((t) => {
      const next = [...t.fencers]
      next.splice(to, 0, ...next.splice(from, 1))
      return { ...t, fencers: next }
    })

  const remove = (fencer: Fencer, index: number) => {
    update((t) => ({ ...t, fencers: t.fencers.filter((f) => f.id !== fencer.id) }))
    setMessage({
      text: `Removed ${fullName(fencer)}`,
      undo: () => update((t) => ({ ...t, fencers: t.fencers.toSpliced(index, 0, fencer) })),
    })
  }

  const importCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0]
    e.target.value = ''
    if (!picked) return
    const parsed = parseFencerCsv(await picked.text())
    if (parsed.missingColumns.length > 0) {
      setMessage({ text: `No ${parsed.missingColumns.join(' or ')} column found in ${picked.name}` })
      return
    }
    const { added } = addFencers(fencers, parsed.fencers)
    update((t) => ({ ...t, fencers: [...t.fencers, ...added] }))
    rememberFencers(added)
    const duplicates = parsed.fencers.length - added.length
    setMessage({
      text: [
        `Added ${plural(added.length, 'fencer')}`,
        duplicates > 0 && `skipped ${plural(duplicates, 'duplicate')}`,
        parsed.skipped > 0 && `skipped ${plural(parsed.skipped, 'row')} without a full name`,
      ]
        .filter(Boolean)
        .join(', '),
    })
  }

  return (
    <Box sx={{ maxWidth: 1080 }}>
      <PageHead title="Entries" note={drawn && 'Pools are drawn.'}>
        {!drawn && (
          <>
            <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={importCsv} />
            <Button color="inherit" onClick={() => file.current?.click()}>Import CSV</Button>
          </>
        )}
        <Button
          variant={drawn ? 'outlined' : 'contained'}
          disabled={fencers.length < 2}
          onClick={() => setDrawing(true)}
        >
          {drawn ? 'Redraw pools' : 'Draw pools'}
        </Button>
      </PageHead>

      {!drawn && (
        <Box sx={{ mb: 4 }}>
          <FencerEntry
            suggestions={roster.filter((r) => !fencers.some((f) => isSameFencer(f, r)))}
            onAdd={(details) => {
              const { added } = addFencers(fencers, [details])
              if (added.length === 0) return `${fullName(details)} is already entered.`
              update((t) => ({ ...t, fencers: [...t.fencers, ...added] }))
              rememberFencers(added)
              return null
            }}
          />
        </Box>
      )}

      {fencers.length > 0 && (
        <Box sx={{ overflowX: 'auto' }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell align="right" sx={{ width: 64, pr: 2 }}>Seed</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Club</TableCell>
                <TableCell>Épée</TableCell>
                <TableCell>Foil</TableCell>
                <TableCell>Saber</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDrag((d) => d && { ...d, over: d.from })
                }
              }}
            >
              {fencers.map((f, i) => {
                const target = drag && drag.over === i && drag.from !== i
                const edge = target && (drag.from > i ? 'top' : 'bottom')
                return (
                  <TableRow
                    key={f.id}
                    draggable={!drawn}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', fullName(f))
                      setDrag({ from: i, over: i })
                    }}
                    onDragOver={(e) => {
                      if (!drag) return
                      e.preventDefault()
                      if (drag.over !== i) setDrag({ ...drag, over: i })
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (drag && drag.from !== i) move(drag.from, i)
                      setDrag(null)
                    }}
                    onDragEnd={() => setDrag(null)}
                    sx={(t) => ({
                      opacity: drag?.from === i ? 0.4 : 1,
                      '& td': edge
                        ? { boxShadow: `inset 0 ${edge === 'top' ? 2 : -2}px ${t.vars!.palette.primary.main}` }
                        : {},
                    })}
                  >
                    <TableCell align="right" sx={{ ...numeric, pr: 2, whiteSpace: 'nowrap' }}>
                      {!drawn && (
                        <DragIndicator
                          aria-hidden
                          sx={{ fontSize: 16, color: 'text.secondary', cursor: 'grab', verticalAlign: '-3px', mr: 1 }}
                        />
                      )}
                      {i + 1}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{fullName(f)}</TableCell>
                    <TableCell>{f.club}</TableCell>
                    {[f.epee, f.foil, f.saber].map((r, k) => (
                      <TableCell key={k} sx={{ ...numeric, color: r === 'U' ? 'text.secondary' : undefined }}>
                        {r}
                      </TableCell>
                    ))}
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap', py: '3px', pr: 0 }}>
                      <IconButton size="small" aria-label={`Edit ${fullName(f)}`} onClick={() => setEditing(f)}>
                        <EditOutlined fontSize="small" />
                      </IconButton>
                      {!drawn && (
                        <IconButton size="small" aria-label={`Remove ${fullName(f)}`} onClick={() => remove(f, i)}>
                          <Close fontSize="small" />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Box>
      )}

      {drawing && (
        <DrawPoolsDialog
          count={fencers.length}
          redraw={drawn}
          onClose={() => setDrawing(false)}
          onDraw={(sizes) => {
            update((t) => ({ ...t, pools: drawPools(t.fencers.map((f) => f.id), sizes), bracket: null }))
            navigate(`/t/${tournament.id}/pools`)
          }}
        />
      )}
      {editing && (
        <FencerDialog
          title="Edit fencer"
          action="Save"
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(value) => {
            const details = cleanDetails(value)
            if (fencers.some((f) => f.id !== editing.id && isSameFencer(f, details))) {
              return `${fullName(details)} is already entered.`
            }
            update((t) => ({
              ...t,
              fencers: t.fencers.map((f) => (f.id === editing.id ? { ...details, id: f.id } : f)),
            }))
            rememberFencers([details])
            return null
          }}
        />
      )}
      <Snackbar
        open={message !== null}
        autoHideDuration={6000}
        onClose={(_, reason) => reason !== 'clickaway' && setMessage(null)}
        message={message?.text}
        action={
          message?.undo && (
            <Button
              size="small"
              color="inherit"
              onClick={() => {
                message.undo?.()
                setMessage(null)
              }}
            >
              Undo
            </Button>
          )
        }
      />
    </Box>
  )
}
