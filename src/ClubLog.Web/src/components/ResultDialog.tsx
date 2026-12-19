import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import { useRef, useState } from 'react'
import { resultsLost, type BracketBout } from '../domain/bracket'
import { fullName, type Bracket, type BracketResult, type Fencer } from '../domain/types'
import { ScoreInput } from './ScoreInput'

interface Props {
  bout: BracketBout
  bracket: Bracket
  title: string
  fencer: (id: string) => Fencer
  onSave: (result: BracketResult | null) => void
  onClose: () => void
}

export function ResultDialog({ bout, bracket, title, fencer, onSave, onClose }: Props) {
  const topId = bout.top.fencerId!
  const bottomId = bout.bottom.fencerId!
  const [topScore, setTopScore] = useState(bout.top.score)
  const [bottomScore, setBottomScore] = useState(bout.bottom.score)
  const [priority, setPriority] = useState(bout.winnerId)

  const second = useRef<HTMLInputElement>(null)

  const complete = topScore !== null && bottomScore !== null
  const level = complete && topScore === bottomScore
  const winnerId = !complete ? null : level ? priority : topScore > bottomScore ? topId : bottomId
  const result: BracketResult | null =
    complete && winnerId !== null ? { topId, bottomId, topScore, bottomScore, winnerId } : null

  const lost = result ? resultsLost(bracket, bout.key, result) : 0
  const lostOnClear = resultsLost(bracket, bout.key, null)

  const row = (id: string, seed: number | null, score: number | null, set: (v: number | null) => void, first: boolean) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1, borderBottom: 1, borderColor: 'divider' }}>
      <Box sx={{ width: 22, textAlign: 'right', color: 'text.secondary', fontSize: '0.8125rem' }}>{seed}</Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ fontWeight: winnerId === id ? 700 : 500 }}>{fullName(fencer(id))}</Box>
        <Box sx={{ typography: 'body2', color: 'text.secondary' }}>{fencer(id).club}</Box>
      </Box>
      <Box sx={{ width: 60, height: 44, border: 1, borderColor: 'text.secondary', fontSize: '1.25rem' }}>
        <ScoreInput
          ref={first ? undefined : second}
          autoFocus={first}
          aria-label={`Score for ${fullName(fencer(id))}`}
          value={score}
          onChange={set}
          // Enter goes to the second score first. From there it submits the form.
          onKeyDown={(e) => {
            if (!first || e.key !== 'Enter') return
            e.preventDefault()
            second.current?.focus()
          }}
        />
      </Box>
    </Box>
  )

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!result) return
          onSave(result)
          onClose()
        }}
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          {row(topId, bout.top.seed, topScore, setTopScore, true)}
          {row(bottomId, bout.bottom.seed, bottomScore, setBottomScore, false)}
          {level && (
            <Box sx={{ mt: 2 }}>
              <Box id="priority">The scores are level. Who won?</Box>
              <RadioGroup aria-labelledby="priority" value={priority ?? ''} onChange={(_, v) => setPriority(v)}>
                {[topId, bottomId].map((id) => (
                  <FormControlLabel key={id} value={id} control={<Radio size="small" />} label={fullName(fencer(id))} />
                ))}
              </RadioGroup>
            </Box>
          )}
          {lost > 0 && (
            <Box role="status" sx={{ mt: 2, color: 'warning.main' }}>
              This changes who advances, so {lost === 1 ? 'one later result' : `${lost} later results`} will be deleted.
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          {bout.status === 'done' && (
            <Button
              color="error"
              sx={{ mr: 'auto' }}
              onClick={() => {
                onSave(null)
                onClose()
              }}
            >
              {lostOnClear > 0 ? `Clear this and ${lostOnClear} later` : 'Clear result'}
            </Button>
          )}
          <Button color="inherit" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!result}>Save</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
