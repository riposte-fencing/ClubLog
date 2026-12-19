import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import { useMemo, useState } from 'react'
import { describeLayout, poolLayouts } from '../domain/pools'

interface Props {
  count: number
  redraw: boolean
  onDraw: (sizes: number[]) => void
  onClose: () => void
}

export function DrawPoolsDialog({ count, redraw, onDraw, onClose }: Props) {
  const layouts = useMemo(() => poolLayouts(count), [count])
  const [choice, setChoice] = useState(0)
  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Split {count} fencers into pools</DialogTitle>
      <DialogContent>
        {redraw && (
          <Alert severity="warning" variant="outlined" sx={{ mb: 2 }}>
            Redrawing deletes every pool score and the bracket.
          </Alert>
        )}
        <RadioGroup
          aria-label="Pool sizes"
          value={choice}
          onChange={(_, v) => setChoice(Number(v))}
        >
          {layouts.map((sizes, i) => (
            <FormControlLabel
              key={i}
              value={i}
              control={<Radio size="small" />}
              label={
                <>
                  {describeLayout(sizes)}
                  {i === 0 && layouts.length > 1 && (
                    <Box component="span" sx={{ color: 'text.secondary' }}> (recommended)</Box>
                  )}
                </>
              }
            />
          ))}
        </RadioGroup>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          color={redraw ? 'error' : 'primary'}
          onClick={() => onDraw(layouts[choice]!)}
        >
          {redraw ? 'Redraw pools' : 'Draw pools'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
