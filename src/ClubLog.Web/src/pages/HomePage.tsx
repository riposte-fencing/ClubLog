import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { gutter, Header, PageHead } from '../components/Header'
import { currentStage, stageName } from '../components/TournamentLayout'
import type { Tournament } from '../domain/types'
import { createTournament, deleteTournament, useStore } from '../store'
import { numeric } from '../theme'

const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

export function HomePage() {
  const { tournaments } = useStore()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [deleting, setDeleting] = useState<Tournament | null>(null)

  return (
    <>
      <Header />
      <Box component="main" sx={{ ...gutter, pt: 3, pb: 8, maxWidth: 860 }}>
        <PageHead
          title="Tournaments"
          note="Saved in this browser only."
        />
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) navigate(`/t/${createTournament(name).id}`)
          }}
          sx={{ display: 'flex', gap: 1, mb: 4, maxWidth: 520 }}
        >
          <TextField
            fullWidth
            label="New tournament name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" variant="contained" disabled={!name.trim()}>Create</Button>
        </Box>

        {tournaments.length > 0 && (
          <Box sx={{ overflowX: 'auto' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Step</TableCell>
                  <TableCell align="right">Fencers</TableCell>
                  <TableCell>Last changed</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {tournaments.map((t) => {
                  const stage = currentStage(t)
                  return (
                    <TableRow key={t.id}>
                      <TableCell>
                        <Link
                          component={RouterLink}
                          to={`/t/${t.id}/${stage}`}
                          underline="hover"
                          sx={{ fontWeight: 600 }}
                        >
                          {t.name}
                        </Link>
                      </TableCell>
                      <TableCell>{stageName(stage)}</TableCell>
                      <TableCell align="right" sx={{ ...numeric, pr: 4 }}>{t.fencers.length}</TableCell>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{date.format(new Date(t.updatedAt))}</TableCell>
                      <TableCell align="right">
                        <IconButton size="small" aria-label={`Delete ${t.name}`} onClick={() => setDeleting(t)}>
                          <DeleteOutlined fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Box>
        )}
      </Box>
      <ConfirmDialog
        open={deleting !== null}
        title="Delete tournament?"
        body={`“${deleting?.name}” and all its scores will be deleted. This can’t be undone.`}
        action="Delete"
        onConfirm={() => deleting && deleteTournament(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}
