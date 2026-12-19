import { createTheme } from '@mui/material/styles'

interface SheetColors {
  /** Squares on the diagonal, where a fencer would meet themselves. */
  void: string
  win: string
  tie: string
  /** Heavy rules: table heads, bracket lines. */
  rule: string
}

declare module '@mui/material/styles' {
  interface Palette {
    sheet: SheetColors
  }
  interface PaletteOptions {
    sheet: SheetColors
  }
}

export const condensed = { fontStretch: '85%' } as const
export const numeric = { fontVariantNumeric: 'tabular-nums' } as const

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'data-scheme' },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#0f5f4a', contrastText: '#ffffff' },
        error: { main: '#b3261e' },
        warning: { main: '#8a5a00' },
        background: { default: '#ffffff', paper: '#ffffff' },
        text: { primary: '#17201c', secondary: '#55605a' },
        divider: '#d0d7d3',
        sheet: { void: '#17201c', win: '#dfeee7', tie: '#fbe7b5', rule: '#17201c' },
      },
    },
    dark: {
      palette: {
        primary: { main: '#79c9ad', contrastText: '#0c1512' },
        error: { main: '#f2a19a' },
        warning: { main: '#e9bf62' },
        background: { default: '#161a19', paper: '#1d2221' },
        text: { primary: '#e8edea', secondary: '#a0aaa5' },
        divider: '#39413e',
        sheet: { void: '#050706', win: '#1f3d33', tie: '#54411a', rule: '#8d9893' },
      },
    },
  },
  shape: { borderRadius: 3 },
  typography: {
    fontFamily: '"Archivo Variable", "Helvetica Neue", Arial, sans-serif',
    h1: { fontSize: '1.625rem', fontWeight: 650, lineHeight: 1.25, letterSpacing: '-0.01em' },
    h2: { fontSize: '1.0625rem', fontWeight: 650, lineHeight: 1.4 },
    body1: { fontSize: '0.9375rem' },
    body2: { fontSize: '0.875rem' },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: { 'input, textarea, select': { fontFamily: 'inherit' } },
    },
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
      styleOverrides: {
        root: ({ theme: t }) => ({
          '&.Mui-focusVisible': {
            outline: `2px solid ${(t.vars ?? t).palette.primary.main}`,
            outlineOffset: 2,
          },
        }),
      },
    },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiDialogTitle: { styleOverrides: { root: { fontSize: '1.125rem', fontWeight: 650 } } },
    MuiDialogActions: { styleOverrides: { root: { padding: '12px 24px 20px' } } },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme: t }) => ({
          padding: '7px 12px 7px 0',
          fontSize: '0.9375rem',
          borderBottomColor: (t.vars ?? t).palette.divider,
        }),
        head: ({ theme: t }) => ({
          fontSize: '0.8125rem',
          fontWeight: 600,
          color: (t.vars ?? t).palette.text.secondary,
          borderBottom: `2px solid ${(t.vars ?? t).palette.sheet.rule}`,
          whiteSpace: 'nowrap',
        }),
      },
    },
    MuiTab: {
      styleOverrides: { root: { minWidth: 0, minHeight: 44, padding: '10px 0', marginRight: 24 } },
    },
    MuiTabs: { styleOverrides: { root: { minHeight: 44 } } },
  },
})
