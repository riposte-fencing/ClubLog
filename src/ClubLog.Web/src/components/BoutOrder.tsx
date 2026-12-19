import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import { activeBouts, boutWinner, isScored, isUnresolvedTie, setScore, setTieWinner } from '../domain/pools'
import { fullName, type Fencer, type Pool } from '../domain/types'
import { condensed, numeric } from '../theme'
import { ScoreInput } from './ScoreInput'

interface Props {
  pool: Pool
  locked: boolean
  fencer: (id: string) => Fencer
  onChange: (change: (pool: Pool) => Pool) => void
}

/** The pool's bouts in fencing order. Scores can be entered here or on the sheet. */
export function BoutOrder({ pool, locked, fencer, onChange }: Props) {
  const bouts = activeBouts(pool)
  const next = locked ? undefined : bouts.find((b) => !isScored(b))
  return (
    <Box component="ol" data-score-boxes sx={{ ...numeric, ...condensed, listStyle: 'none', m: 0, p: 0, borderTop: 2, borderColor: 'sheet.rule' }}>
      {bouts.map((bout, i) => {
        const winner = boutWinner(bout)
        const tied = isUnresolvedTie(bout)
        const side = (id: string, align: 'left' | 'right') => (
          <Box
            sx={{
              flex: '1 1 0',
              minWidth: 0,
              textAlign: align,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontWeight: winner === id ? 700 : 400,
              color: winner !== null && winner !== id ? 'text.secondary' : undefined,
            }}
          >
            {fullName(fencer(id))}
          </Box>
        )
        const input = (id: string, opponent: string, score: number | null) => (
          <Box sx={{ width: 34, height: 28, flexShrink: 0, border: 1, borderColor: 'divider', bgcolor: 'background.default' }}>
            <ScoreInput
              autoAdvance
              aria-label={`Bout ${i + 1}: ${fullName(fencer(id))} against ${fullName(fencer(opponent))}`}
              disabled={locked}
              value={score}
              onChange={(v) => onChange((p) => setScore(p, bout.id, id, v))}
            />
          </Box>
        )
        return (
          <Box
            component="li"
            key={bout.id}
            sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: tied ? 'sheet.tie' : undefined, py: 0.5 }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ width: 26, flexShrink: 0, color: 'text.secondary', fontSize: '0.8125rem', pl: tied ? 0.5 : 0 }}>
                {i + 1}
              </Box>
              {side(bout.left, 'right')}
              {input(bout.left, bout.right, bout.leftScore)}
              {input(bout.right, bout.left, bout.rightScore)}
              {side(bout.right, 'left')}
              <Box sx={{ width: 34, flexShrink: 0, fontSize: '0.8125rem', fontWeight: 600, color: 'primary.main' }}>
                {bout === next && 'Next'}
              </Box>
            </Box>
            {tied && (
              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 1, pt: 0.75, pb: 0.25 }}>
                Who won?
                {[bout.left, bout.right].map((id) => (
                  <Button
                    key={id}
                    size="small"
                    variant="outlined"
                    color="inherit"
                    onClick={() => onChange((p) => setTieWinner(p, bout.id, id))}
                  >
                    {fullName(fencer(id))}
                  </Button>
                ))}
              </Box>
            )}
          </Box>
        )
      })}
    </Box>
  )
}
