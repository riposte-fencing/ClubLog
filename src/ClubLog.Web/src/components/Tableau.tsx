import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import { roundName, type BracketBout, type BracketSide } from '../domain/bracket'
import { fullName, type Fencer } from '../domain/types'
import { condensed, numeric } from '../theme'

const COLUMN = 216
const PITCH = 36 // distance between neighbouring lines in the first round
const TEXT = 26 // height of the name sitting on a line
const HEAD = 44

/** Distance from the top to line `i` of round `r`. Each line sits midway between its feeders. */
const lineY = (r: number, i: number) => HEAD + TEXT + PITCH * (2 ** r * (i + 0.5) - 0.5)

interface Props {
  rounds: BracketBout[][]
  fencer: (id: string) => Fencer
  onSelect: (bout: BracketBout) => void
}

/** The classic paper tableau: names on lines, each bout's two lines joined into the next. */
export function Tableau({ rounds, fencer, onSelect }: Props) {
  const final = rounds.at(-1)![0]!
  const lines = rounds[0]!.length * 2
  const height = lineY(0, lines - 1) + 12

  const name = (side: BracketSide) =>
    side.bye ? 'Bye' : side.fencerId ? fullName(fencer(side.fencerId)) : ''

  return (
    <Box sx={{ overflowX: 'auto', pb: 2 }}>
      <Box sx={{ ...numeric, ...condensed, position: 'relative', height, width: COLUMN * (rounds.length + 1) }}>
        {rounds.map((_, r) => (
          <Box
            key={r}
            component="h2"
            sx={{ position: 'absolute', left: r * COLUMN, top: 0, m: 0, pl: r === 0 ? 0 : 1.5, typography: 'body2', color: 'text.secondary', fontWeight: 600 }}
          >
            {roundName(r, rounds.length)}
          </Box>
        ))}

        {rounds.flat().map((bout) => {
          const top = lineY(bout.round, bout.index * 2)
          const bottom = lineY(bout.round, bout.index * 2 + 1)
          const playable = bout.status === 'ready' || bout.status === 'done'
          const line = (side: BracketSide, y: number) => {
            const won = bout.status === 'done' && side.fencerId === bout.winnerId
            const lost = bout.status === 'done' && !won
            return (
              <Box
                component="span"
                sx={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: y - top,
                  height: TEXT,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  pl: bout.round === 0 ? 0 : 1.5,
                  pr: 1,
                  borderBottom: 1,
                  borderColor: 'sheet.rule',
                  fontWeight: won ? 700 : 400,
                  color: lost || side.bye ? 'text.secondary' : 'text.primary',
                }}
              >
                <Box component="span" sx={{ width: 20, flexShrink: 0, fontSize: '0.75rem', fontWeight: 400, color: 'text.secondary', textAlign: 'right' }}>
                  {side.seed}
                </Box>
                <Box component="span" sx={{ flex: 1, minWidth: 0, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {name(side)}
                </Box>
                {bout.status === 'done' && side.score}
                {bout.status === 'ready' && (
                  <Box component="span" sx={{ width: 22, height: 17, border: 1, borderColor: 'primary.main' }} />
                )}
              </Box>
            )
          }
          const box = {
            position: 'absolute',
            left: bout.round * COLUMN,
            top: top - TEXT,
            width: COLUMN,
            height: bottom - top + TEXT,
            display: 'block',
            font: 'inherit',
          } as const
          const content = (
            <>
              {line(bout.top, top)}
              {line(bout.bottom, bottom)}
              <Box component="span" sx={{ position: 'absolute', right: 0, top: TEXT - 1, bottom: 0, borderRight: 1, borderColor: 'sheet.rule' }} />
            </>
          )
          if (!playable) return <Box key={bout.key} sx={box}>{content}</Box>
          const action = bout.status === 'done' ? 'Edit result' : 'Enter result'
          return (
            <ButtonBase
              key={bout.key}
              aria-label={`${action}: ${name(bout.top)} against ${name(bout.bottom)}, ${roundName(bout.round, rounds.length)}`}
              onClick={() => onSelect(bout)}
              sx={{ ...box, '&:hover': { bgcolor: 'sheet.win' } }}
            >
              {content}
            </ButtonBase>
          )
        })}

        <Box
          sx={{
            position: 'absolute',
            left: rounds.length * COLUMN,
            top: lineY(rounds.length, 0) - TEXT,
            width: COLUMN - 16,
            height: TEXT,
            pl: 1.5,
            borderBottom: 2,
            borderColor: 'sheet.rule',
            fontSize: '1.0625rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {final.winnerId && fullName(fencer(final.winnerId))}
        </Box>
      </Box>
    </Box>
  )
}
