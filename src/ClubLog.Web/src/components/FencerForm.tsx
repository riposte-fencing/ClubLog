import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControlLabel from '@mui/material/FormControlLabel'
import TextField from '@mui/material/TextField'
import { useRef, useState, type RefObject } from 'react'
import { emptyFencer, hasName } from '../domain/fencers'
import { fullName, type Fencer, type FencerDetails } from '../domain/types'

interface FieldsProps {
  value: FencerDetails
  onChange: (value: FencerDetails) => void
  /** Known fencers to suggest while typing a first name. */
  suggestions?: Fencer[]
  /** Leave the club alone when a suggestion is picked. */
  keepClub?: boolean
  firstField?: RefObject<HTMLInputElement | null>
}

function FencerFields({ value, onChange, suggestions = [], keepClub, firstField }: FieldsProps) {
  const set = (change: Partial<FencerDetails>) => onChange({ ...value, ...change })
  const rating = (key: 'epee' | 'foil' | 'saber', label: string) => (
    <TextField
      label={label}
      placeholder="U"
      value={value[key]}
      onChange={(e) => set({ [key]: e.target.value })}
      sx={{ flex: '1 1 72px', maxWidth: 96 }}
    />
  )
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
      <Autocomplete<Fencer, false, true, true>
        freeSolo
        disableClearable
        options={suggestions}
        inputValue={value.firstName}
        value={value.firstName}
        onInputChange={(_, text, reason) => {
          if (reason === 'input') set({ firstName: text })
        }}
        onChange={(_, picked) => {
          if (typeof picked === 'string') return
          const { id: _id, ...details } = picked
          onChange({ ...details, club: keepClub ? value.club : details.club })
        }}
        getOptionLabel={(o) => (typeof o === 'string' ? o : o.firstName)}
        getOptionKey={(o) => (typeof o === 'string' ? o : o.id)}
        filterOptions={(options, { inputValue }) => {
          const typed = inputValue.trim().toLowerCase()
          if (!typed) return []
          return options.filter((o) => fullName(o).toLowerCase().startsWith(typed)).slice(0, 5)
        }}
        renderOption={({ key, ...props }, o) => (
          <li key={key} {...props}>
            <Box>
              {fullName(o)}
              <Box sx={{ typography: 'body2', color: 'text.secondary' }}>{o.club}</Box>
            </Box>
          </li>
        )}
        renderInput={(params) => (
          <TextField {...params} autoFocus label="First name" inputRef={firstField} />
        )}
        slotProps={{ popper: { style: { minWidth: 240 }, placement: 'bottom-start' } }}
        sx={{ flex: '2 1 150px' }}
      />
      <TextField
        label="Last name"
        value={value.lastName}
        onChange={(e) => set({ lastName: e.target.value })}
        sx={{ flex: '2 1 150px' }}
      />
      <TextField
        label="Club"
        placeholder="Unattached"
        value={value.club}
        onChange={(e) => set({ club: e.target.value })}
        sx={{ flex: '2 1 150px' }}
      />
      {rating('epee', 'Épée')}
      {rating('foil', 'Foil')}
      {rating('saber', 'Saber')}
    </Box>
  )
}

interface EntryProps {
  suggestions: Fencer[]
  /** Returns an error to show, or null when the fencer was added. */
  onAdd: (fencer: FencerDetails) => string | null
}

/** Stays in place after each fencer, so a whole list can be typed without touching the mouse. */
export function FencerEntry({ suggestions, onAdd }: EntryProps) {
  const [value, setValue] = useState(emptyFencer())
  const [keepClub, setKeepClub] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const first = useRef<HTMLInputElement>(null)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!hasName(value)) {
          setError('Enter a first and last name.')
          return
        }
        const problem = onAdd(value)
        setError(problem)
        if (problem) return
        setValue(emptyFencer(keepClub ? value.club : ''))
        first.current?.focus()
      }}
    >
      <FencerFields
        value={value}
        onChange={(v) => {
          setValue(v)
          setError(null)
        }}
        suggestions={suggestions}
        keepClub={keepClub}
        firstField={first}
      />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 2, mt: 1 }}>
        <Button type="submit" variant="outlined">Add fencer</Button>
        <FormControlLabel
          control={<Checkbox size="small" checked={keepClub} onChange={(_, on) => setKeepClub(on)} />}
          label="Keep the club for the next fencer"
          slotProps={{ typography: { variant: 'body2' } }}
        />
        <Box role="alert" sx={{ typography: 'body2', color: 'error.main' }}>{error}</Box>
      </Box>
    </form>
  )
}

interface DialogProps {
  title: string
  action: string
  initial?: FencerDetails
  suggestions?: Fencer[]
  onSave: (fencer: FencerDetails) => string | null
  onClose: () => void
}

export function FencerDialog({ title, action, initial, suggestions, onSave, onClose }: DialogProps) {
  const [value, setValue] = useState(initial ?? emptyFencer())
  const [error, setError] = useState<string | null>(null)
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation()
          const problem = onSave(value)
          setError(problem)
          if (!problem) onClose()
        }}
      >
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 1 }}>
            <FencerFields value={value} onChange={setValue} suggestions={suggestions} />
          </Box>
          <Box role="alert" sx={{ typography: 'body2', color: 'error.main', mt: 1 }}>{error}</Box>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!hasName(value)}>{action}</Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
