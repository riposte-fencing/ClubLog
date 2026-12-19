import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { Link, useNavigate } from 'react-router'
import { PageHead } from '../components/Header'
import { useTournament } from '../components/TournamentLayout'
import { placeLabel, seeding } from '../domain/pools'
import { fullName } from '../domain/types'
import { numeric } from '../theme'

export function SeedingPage() {
  const { tournament, update, fencer } = useTournament()
  const navigate = useNavigate()
  const ranked = seeding(tournament)
  const bracketPath = `/t/${tournament.id}/bracket`
  const tied = ranked.some((r) => r.tied)

  return (
    <Box sx={{ maxWidth: 860 }}>
      <PageHead
        title="Seeding"
        note={tied && 'Ties (T) are ordered by lot.'}
      >
        {tournament.bracket ? (
          <Button variant="outlined" component={Link} to={bracketPath}>Go to bracket</Button>
        ) : (
          <Button
            variant="contained"
            disabled={ranked.length < 2}
            onClick={() => {
              update((t) => ({ ...t, bracket: { seeds: ranked.map((r) => r.fencerId), results: {} } }))
              navigate(bracketPath)
            }}
          >
            Start bracket
          </Button>
        )}
      </PageHead>
      <Box sx={{ overflowX: 'auto' }}>
        <Table sx={numeric}>
          <TableHead>
            <TableRow>
              <TableCell align="right" sx={{ width: 56, pr: 2 }}>Place</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Club</TableCell>
              <TableCell align="right">Pool</TableCell>
              <TableCell align="right">Won</TableCell>
              <TableCell align="right">V/M</TableCell>
              <TableCell align="right">Ind</TableCell>
              <TableCell align="right">TS</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ranked.map((r) => {
              const f = fencer(r.fencerId)
              return (
                <TableRow key={r.fencerId}>
                  <TableCell align="right" sx={{ pr: 2 }}>{placeLabel(r)}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{fullName(f)}</TableCell>
                  <TableCell>{f.club}</TableCell>
                  <TableCell align="right">{r.poolNumber}</TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{r.stats.victories} of {r.stats.fenced}</TableCell>
                  <TableCell align="right">{r.stats.ratio.toFixed(2)}</TableCell>
                  <TableCell align="right">{r.stats.indicator > 0 ? `+${r.stats.indicator}` : String(r.stats.indicator).replace('-', '−')}</TableCell>
                  <TableCell align="right">{r.stats.scored}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Box>
    </Box>
  )
}
