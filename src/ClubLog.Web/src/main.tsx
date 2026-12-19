import '@fontsource-variable/archivo/wdth.css'
import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router'
import { App } from './App'
import { theme } from './theme'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme} defaultMode="system">
      <CssBaseline />
      {/* Render navigation at once. In a transition, a score typed right after switching pools
          would still land in the old one. */}
      <HashRouter useTransitions={false}>
        <App />
      </HashRouter>
    </ThemeProvider>
  </StrictMode>,
)
