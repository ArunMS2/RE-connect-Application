import { ReactNode, useState } from 'react';
import { Box, IconButton, Typography, AppBar, Toolbar } from '@mui/material';
import ArrowBackIosNewIcon from '@mui/icons-material/ArrowBackIosNew';
import MenuIcon from '@mui/icons-material/Menu';
import { useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function BdmShell({
  title,
  subtitle,
  onBack,
  headerActions,
  children,
  footer,
  bottomNav,
}: {
  title: string;
  subtitle?: string;
  onBack?: (() => void) | boolean;
  headerActions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  bottomNav?: ReactNode;
}) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <Box sx={{ minHeight: '100dvh', bgcolor: '#EEF1FA', display: 'flex', justifyContent: 'center' }}>
      <Box
        sx={{
          width: '100%',
          maxWidth: 460,
          bgcolor: '#F7F8FC',
          minHeight: '100dvh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: { xs: 'none', sm: '0 0 40px rgba(15,23,42,0.08)' },
        }}
      >
        <AppBar
          position="sticky"
          color="transparent"
          elevation={0}
          className="safe-top"
          sx={{ top: 0, background: 'linear-gradient(135deg, rgba(59,91,252,0.96) 0%, rgba(76,110,255,0.96) 100%)', backdropFilter: 'blur(12px)', zIndex: 5 }}
        >
          <Toolbar sx={{ gap: 1 }}>
            {onBack ? (
              <IconButton size="small" onClick={() => (typeof onBack === 'function' ? onBack() : navigate(-1))} sx={{ color: '#fff' }}>
                <ArrowBackIosNewIcon fontSize="small" />
              </IconButton>
            ) : (
              <IconButton size="small" onClick={() => setSidebarOpen(true)} aria-label="Open menu" sx={{ color: '#fff' }}>
                <MenuIcon />
              </IconButton>
            )}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2} noWrap sx={{ color: '#fff' }}>
                {title || '\u00A0'}
              </Typography>
              {subtitle && (
                <Typography variant="caption" noWrap sx={{ display: 'block', color: 'rgba(255,255,255,0.85)' }}>
                  {subtitle}
                </Typography>
              )}
            </Box>
            {headerActions}
          </Toolbar>
        </AppBar>

        <Box sx={{ flex: 1, p: 2, pb: footer ? 12 : bottomNav ? 9 : 3 }}>{children}</Box>

        {footer && (
          <Box
            className="safe-bottom"
            sx={{
              position: 'sticky',
              bottom: bottomNav ? 64 : 0,
              bgcolor: '#fff',
              borderTop: '1px solid #EEF0F6',
              p: 2,
              zIndex: 4,
            }}
          >
            {footer}
          </Box>
        )}

        {bottomNav}
      </Box>

      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </Box>
  );
}
