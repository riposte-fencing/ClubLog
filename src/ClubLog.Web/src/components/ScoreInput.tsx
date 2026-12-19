import { styled } from '@mui/material/styles'
import type { ComponentProps } from 'react'
import { numeric } from '../theme'

const Field = styled('input')(({ theme }) => ({
  ...numeric,
  boxSizing: 'border-box',
  width: '100%',
  height: '100%',
  padding: 0,
  border: 0,
  borderRadius: 0,
  background: 'transparent',
  color: 'inherit',
  font: 'inherit',
  textAlign: 'center',
  '&:focus': { outline: `2px solid ${(theme.vars ?? theme).palette.primary.main}`, outlineOffset: -2 },
  '&:disabled': { color: 'inherit', opacity: 1 },
}))

interface Props extends Omit<ComponentProps<typeof Field>, 'value' | 'onChange' | 'onInput'> {
  value: number | null
  onChange: (value: number | null) => void
  /**
   * For pools, where every score is a single digit: typing one replaces what is there and moves
   * to the next box inside the nearest `data-score-boxes` element.
   */
  autoAdvance?: boolean
}

const lastDigit = (text: string | null) => text?.match(/\d(?=\D*$)/)?.[0]

function focusNext(box: HTMLInputElement) {
  const group = box.closest('[data-score-boxes]')
  if (!group) return
  const boxes = [...group.querySelectorAll<HTMLInputElement>('input:enabled')]
  boxes[boxes.indexOf(box) + 1]?.focus()
}

/** A bare score box. Takes digits only, and an emptied box means no score yet, not zero. */
export function ScoreInput({ value, onChange, autoAdvance, ...props }: Props) {
  return (
    <Field
      {...props}
      inputMode="numeric"
      autoComplete="off"
      value={value ?? ''}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const typed = autoAdvance ? lastDigit((e.nativeEvent as InputEvent).data) : undefined
        const digits = typed ?? e.target.value.replace(/\D/g, '').slice(0, autoAdvance ? 1 : 2)
        onChange(digits === '' ? null : Number(digits))
      }}
      // Separate from onChange, which React skips when the same digit is typed over itself.
      onInput={(e) => {
        if (autoAdvance && lastDigit((e.nativeEvent as InputEvent).data)) focusNext(e.currentTarget)
      }}
    />
  )
}
