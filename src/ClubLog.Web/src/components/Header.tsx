import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined'
import LightModeOutlined from '@mui/icons-material/LightModeOutlined'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Tooltip from '@mui/material/Tooltip'
import { useColorScheme } from '@mui/material/styles'
import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router'

export const gutter = { px: { xs: 2, sm: 4 } } as const

export function Header({ children, below }: { children?: ReactNode; below?: ReactNode }) {
  const { mode, systemMode, setMode } = useColorScheme()
  const dark = (mode === 'system' ? systemMode : mode) === 'dark'
  const label = dark ? 'Use light colours' : 'Use dark colours'
  return (
    <Box component="header" sx={{ ...gutter, borderBottom: 1, borderColor: 'divider' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 52 }}>
        <Link component={RouterLink} to="/" color="primary" underline="none" sx={{ fontWeight: 700 }}>
          ClubLog
        </Link>
        {children}
        <Tooltip title={label}>
          <IconButton
            aria-label={label}
            size="small"
            onClick={() => setMode(dark ? 'light' : 'dark')}
            sx={{ ml: 'auto' }}
          >
            {dark ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
          </IconButton>
        </Tooltip>
      </Box>
      {below}
    </Box>
  )
}

/** Page title on the left, the step's main action on the right. */
export function PageHead({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 3,
        rowGap: 1.5,
        mb: 3,
      }}
    >
      <Box sx={{ flex: '1 1 260px' }}>
        <Box component="h1" sx={{ typography: 'h1', m: 0 }}>{title}</Box>
        {note && <Box sx={{ typography: 'body2', color: 'text.secondary', mt: 0.25 }}>{note}</Box>}
      </Box>
      {children && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>{children}</Box>}
    </Box>
  )
}
