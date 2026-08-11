import { createTheme } from '@mui/material/styles';

// Native system font stack — the same fonts iOS/Android/Windows/macOS use for
// their own first-party apps, so the app doesn't feel like a webpage wearing
// an app costume. No webfont download, no flash-of-unstyled-text either.
const SYSTEM_FONTS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const theme = createTheme({
  palette: {
    primary: { main: '#0B5CFF', dark: '#0A46C7', light: '#4C82FF', contrastText: '#fff' },
    secondary: { main: '#0F172A' },
    success: { main: '#17A34A' },
    warning: { main: '#F59E0B' },
    error: { main: '#E23D3D' },
    background: { default: '#F4F6FB', paper: '#FFFFFF' },
    text: { primary: '#0F172A', secondary: '#64748B' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: SYSTEM_FONTS,
    h1: { fontWeight: 800 },
    h2: { fontWeight: 800 },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    button: { fontWeight: 600, textTransform: 'none' },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 10, paddingTop: 10, paddingBottom: 10, minHeight: 44 },
        contained: { boxShadow: 'none', '&:hover': { boxShadow: 'none' }, '&:active': { transform: 'scale(0.98)' } },
      },
    },
    MuiCheckbox: { styleOverrides: { root: { padding: 8 } } },
    MuiRadio: { styleOverrides: { root: { padding: 8 } } },
    MuiListItemButton: { styleOverrides: { root: { minHeight: 44 } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: 16, boxShadow: '0 1px 2px rgba(15,23,42,0.06), 0 1px 12px rgba(15,23,42,0.04)' },
      },
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
  },
});

export const healthColor = (health: string) => {
  switch (health) {
    case 'Healthy':
      return { color: '#16A34A', bg: '#E7F8ED' };
    case 'Needs Attention':
      return { color: '#B45309', bg: '#FEF3DA' };
    case 'Dormant':
      return { color: '#DC2626', bg: '#FDE8E8' };
    default:
      return { color: '#64748B', bg: '#F1F5F9' };
  }
};

export const priorityColor = (priority: string) => {
  if (priority === 'High Priority') return { color: '#DC2626', bg: '#FDE8E8' };
  if (priority === 'Medium Priority') return { color: '#B45309', bg: '#FEF3DA' };
  return { color: '#16A34A', bg: '#E7F8ED' };
};
