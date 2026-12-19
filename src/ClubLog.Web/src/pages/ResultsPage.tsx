import Box from '@mui/material/Box'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import { PageHead } from '../components/Header'
import { useTournament } from '../components/TournamentLayout'
import { finalStandings } from '../domain/bracket'
import { placeLabel } from '../domain/pools'
import { fullName } from '../domain/types'
import { numeric } from '../theme'

export function ResultsPage() {
  const { tournament, fencer } = useTournament()
  const standings = finalStandings(tournament.bracket!)!
  const withdrawn = tournament.pools.flatMap((p) => p.withdrawnIds)

  return (
    <Box sx={{ maxWidth: 720 }}>
      <PageHead title="Final results" />
      <Table sx={numeric}>
        <TableHead>
          <TableRow>
            <TableCell align="right" sx={{ width: 56, pr: 2 }}>Place</TableCell>
            <TableCell>Name</TableCell>
            <TableCell>Club</TableCell>
            <TableCell align="right">Seed</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {standings.map((s) => {
            const medal = s.place <= 3
            return (
              <TableRow key={s.fencerId} sx={medal ? { '& td': { fontSize: '1.0625rem', py: 1.25 } } : undefined}>
                <TableCell align="right" sx={{ pr: 2, fontWeight: medal ? 700 : 400 }}>{placeLabel(s)}</TableCell>
                <TableCell sx={{ fontWeight: medal ? 700 : 500 }}>{fullName(fencer(s.fencerId))}</TableCell>
                <TableCell>{fencer(s.fencerId).club}</TableCell>
                <TableCell align="right">{s.seed}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      {withdrawn.length > 0 && (
        <Box sx={{ mt: 2, color: 'text.secondary' }}>
          Withdrew in pools: {withdrawn.map((id) => fullName(fencer(id))).join(', ')}
        </Box>
      )}
    </Box>
  )
}
