import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import { Navigate, Route, Routes } from 'react-router'
import { TournamentLayout } from './components/TournamentLayout'
import { BracketPage } from './pages/BracketPage'
import { EntriesPage } from './pages/EntriesPage'
import { HomePage } from './pages/HomePage'
import { PoolsPage } from './pages/PoolsPage'
import { ResultsPage } from './pages/ResultsPage'
import { SeedingPage } from './pages/SeedingPage'
import { useStore } from './store'

export function App() {
  const { saveFailed } = useStore()
  return (
    <Box sx={{ minHeight: '100dvh' }}>
      {saveFailed && (
        <Alert severity="error" variant="filled" square>
          The browser refused to save your last change. Storage may be full or blocked. Keep this tab
          open, or you will lose it.
        </Alert>
      )}
      <Routes>
        <Route index element={<HomePage />} />
        <Route path="t/:id" element={<TournamentLayout />}>
          <Route index element={<Navigate to="entries" replace />} />
          <Route path="entries" element={<EntriesPage />} />
          <Route path="pools" element={<PoolsPage />} />
          <Route path="seeding" element={<SeedingPage />} />
          <Route path="bracket" element={<BracketPage />} />
          <Route path="results" element={<ResultsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Box>
  )
}
