import PersonOffOutlined from '@mui/icons-material/PersonOffOutlined'
import Undo from '@mui/icons-material/Undo'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import { styled } from '@mui/material/styles'
import type { KeyboardEvent } from 'react'
import { boutWinner, isUnresolvedTie, placeLabel, poolStats, rankPools, setScore, toggleWithdrawn } from '../domain/pools'
import { fullName, type Fencer, type Pool } from '../domain/types'
import { condensed, numeric } from '../theme'
import { ScoreInput } from './ScoreInput'

const CELL = 44

const Sheet = styled('table')(({ theme }) => {
  const { palette } = theme.vars ?? theme
  return {
    ...numeric,
    borderCollapse: 'collapse',
    '& th': { fontSize: '0.8125rem', fontWeight: 600, color: palette.text.secondary },
    '& thead th': { height: 32, borderBottom: `2px solid ${palette.sheet.rule}` },
    '& tbody th, & tbody td': { height: CELL, borderBottom: `1px solid ${palette.divider}`, padding: 0 },
    // Names stay put while the scores scroll under them on a narrow screen.
    '& .number, & .name': { position: 'sticky', zIndex: 1, background: palette.background.default, textAlign: 'left' },
    '& .number': { left: 0, width: 24, minWidth: 24 },
    '& .name': {
      left: 24,
      paddingRight: 12,
      minWidth: 150,
      maxWidth: 240,
      [theme.breakpoints.down('sm')]: { minWidth: 112, maxWidth: 112, overflow: 'hidden' },
    },
    '& .cell': {
      width: CELL,
      minWidth: CELL,
      position: 'relative',
      border: `1px solid ${palette.divider}`,
      textAlign: 'center',
    },
    '& .void': { background: palette.sheet.void },
    '& .win': { background: palette.sheet.win, fontWeight: 700 },
    '& .tie': { background: palette.sheet.tie },
    '& .stat': { minWidth: 42, textAlign: 'center' },
    '& .first-stat': { borderLeft: `2px solid ${palette.sheet.rule}` },
    '& .out': { color: palette.text.secondary },
    '& .out .label': { textDecoration: 'line-through' },
  }
})

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')

/** Arrow keys and Enter move between score boxes, stepping over the blacked-out diagonal. */
function moveFocus(e: KeyboardEvent<HTMLElement>) {
  const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], Enter: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]
  const at = (e.target as HTMLElement).dataset
  if (!step || at.row === undefined) return
  e.preventDefault()
  for (let n = 1; n <= 2; n++) {
    const row = Number(at.row) + step[0]! * n
    const col = Number(at.col) + step[1]! * n
    const next = e.currentTarget.querySelector<HTMLInputElement>(`input[data-row="${row}"][data-col="${col}"]`)
    if (next) {
      next.focus()
      return
    }
  }
}

interface Props {
  pool: Pool
  locked: boolean
  drawSeed: string
  fencer: (id: string) => Fencer
  onChange: (change: (pool: Pool) => Pool) => void
}

export function PoolSheet({ pool, locked, drawSeed, fencer, onChange }: Props) {
  const places = new Map(rankPools([pool], drawSeed).map((r) => [r.fencerId, placeLabel(r)]))
  const started = pool.bouts.some((b) => boutWinner(b) !== null)

  return (
    // The scroll padding keeps a focused box clear of the pinned names.
    <Box sx={{ overflowX: 'auto', scrollPaddingLeft: { xs: '136px', sm: '264px' } }}>
      <Sheet data-score-boxes onKeyDown={moveFocus}>
        <thead>
          <tr>
            <th className="number" />
            <th className="name">Fencer</th>
            {pool.fencerIds.map((id, i) => <th key={id} scope="col">{i + 1}</th>)}
            <th className="stat first-stat"><abbr title="Victories" style={{ textDecoration: 'none' }}>V</abbr></th>
            <th className="stat"><abbr title="Touches scored" style={{ textDecoration: 'none' }}>TS</abbr></th>
            <th className="stat"><abbr title="Touches received" style={{ textDecoration: 'none' }}>TR</abbr></th>
            <th className="stat"><abbr title="Indicator: scored minus received" style={{ textDecoration: 'none' }}>Ind</abbr></th>
            <th className="stat">Place</th>
            {!locked && <th />}
          </tr>
        </thead>
        <tbody>
          {pool.fencerIds.map((id, row) => {
            const f = fencer(id)
            const out = pool.withdrawnIds.includes(id)
            const stats = poolStats(pool, id)
            const action = out ? 'Reinstate' : 'Withdraw'
            return (
              <tr key={id} className={out ? 'out' : undefined}>
                <th className="number" scope="row">{row + 1}</th>
                <td className="name">
                  <Box className="label" sx={{ ...condensed, fontWeight: 600, lineHeight: 1.2 }}>{fullName(f)}</Box>
                  <Box sx={{ ...condensed, fontSize: '0.8125rem', lineHeight: 1.2, color: 'text.secondary' }}>
                    {out ? 'Withdrawn' : f.club}
                  </Box>
                </td>
                {pool.fencerIds.map((opponentId, col) => {
                  if (col === row) return <td key={opponentId} className="cell void" />
                  const bout = pool.bouts.find(
                    (b) => (b.left === id && b.right === opponentId) || (b.right === id && b.left === opponentId),
                  )!
                  const annulled = out || pool.withdrawnIds.includes(opponentId)
                  const result = annulled ? '' : isUnresolvedTie(bout) ? 'tie' : boutWinner(bout) === id ? 'win' : ''
                  return (
                    <td key={opponentId} className={`cell ${result}`}>
                      <ScoreInput
                        autoAdvance
                        data-row={row}
                        data-col={col}
                        aria-label={`${fullName(f)} against ${fullName(fencer(opponentId))}`}
                        disabled={locked || annulled}
                        value={bout.left === id ? bout.leftScore : bout.rightScore}
                        onChange={(v) => onChange((p) => setScore(p, bout.id, id, v))}
                        style={annulled ? { opacity: 0.35, textDecoration: 'line-through' } : undefined}
                      />
                    </td>
                  )
                })}
                <td className="stat first-stat">{out ? '' : stats.victories}</td>
                <td className="stat">{out ? '' : stats.scored}</td>
                <td className="stat">{out ? '' : stats.received}</td>
                <td className="stat">{out ? '' : signed(stats.indicator)}</td>
                <td className="stat"><strong>{started && places.get(id)}</strong></td>
                {!locked && (
                  <td style={{ paddingLeft: 4 }}>
                    <Tooltip title={action}>
                      <IconButton
                        size="small"
                        aria-label={`${action} ${fullName(f)}`}
                        onClick={() => onChange((p) => toggleWithdrawn(p, id))}
                      >
                        {out ? <Undo fontSize="small" /> : <PersonOffOutlined fontSize="small" />}
                      </IconButton>
                    </Tooltip>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </Sheet>
    </Box>
  )
}
