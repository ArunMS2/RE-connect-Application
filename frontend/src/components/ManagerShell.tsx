import { ReactNode, useState } from 'react';
import { Box, List, ListItemButton, ListItemIcon, ListItemText, Typography, Drawer, useMediaQuery, IconButton } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/SpaceDashboardOutlined';
import StoreIcon from '@mui/icons-material/StorefrontOutlined';
import PeopleIcon from '@mui/icons-material/PeopleAltOutlined';
import AssignmentIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import BarChartIcon from '@mui/icons-material/BarChartOutlined';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../api/auth';
import AppIcon from './AppIcon';

const NAV = [
  { label: 'Dashboard', icon: <DashboardIcon />, path: '/manager/dashboard' },
  { label: 'Outlets', icon: <StoreIcon />, path: '/manager/outlets' },
  { label: 'BDMs', icon: <PeopleIcon />, path: '/manager/bdms' },
  { label: 'Visits', icon: <AssignmentIcon />, path: '/manager/visits' },
  { label: 'Reports', icon: <BarChartIcon />, path: '/manager/reports' },
];

const DRAWER_WIDTH = 220;

export default function ManagerShell({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const isSmall = useMediaQuery('(max-width:900px)');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const goTo = (path: string) => {
    navigate(path);
    setDrawerOpen(false);
  };

  const nav = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', width: DRAWER_WIDTH }}>
      <Box sx={{ p: 2.5, pb: 1.5, display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <AppIcon size={32} />
        <Box>
          <Typography variant="h6" fontWeight={800} color="primary.main" lineHeight={1.1}>
            RE-connect
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Manager Console
          </Typography>
        </Box>
      </Box>
      <List sx={{ px: 1.5, flex: 1 }}>
        {NAV.map((n) => (
          <ListItemButton
            key={n.path}
            selected={location.pathname.startsWith(n.path)}
            onClick={() => goTo(n.path)}
            sx={{
              borderRadius: 2,
              mb: 0.5,
              '&.Mui-selected': { bgcolor: 'primary.main', color: '#fff', '& .MuiListItemIcon-root': { color: '#fff' } },
              '&.Mui-selected:hover': { bgcolor: 'primary.dark' },
            }}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>{n.icon}</ListItemIcon>
            <ListItemText primaryTypographyProps={{ fontWeight: 600, fontSize: 14 }}>{n.label}</ListItemText>
          </ListItemButton>
        ))}
      </List>
      <Box sx={{ p: 2 }}>
        <ListItemButton onClick={logout} sx={{ borderRadius: 2 }}>
          <ListItemText primaryTypographyProps={{ fontSize: 13, color: 'text.secondary' }}>Sign out</ListItemText>
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#F4F6FB' }}>
      {!isSmall && (
        <Box sx={{ width: DRAWER_WIDTH, flexShrink: 0, bgcolor: '#fff', borderRight: '1px solid #EEF0F6' }}>{nav}</Box>
      )}
      {isSmall && (
        <Drawer variant="temporary" open={drawerOpen} onClose={() => setDrawerOpen(false)} ModalProps={{ keepMounted: true }}>
          {nav}
        </Drawer>
      )}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box
          sx={{
            px: { xs: 2, md: 4 },
            py: 2.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            bgcolor: '#fff',
            borderBottom: '1px solid #EEF0F6',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {isSmall && (
              <IconButton size="small" onClick={() => setDrawerOpen(true)}>
                <MenuIcon />
              </IconButton>
            )}
            <Typography variant="h6" fontWeight={800}>
              {title}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>{actions}</Box>
        </Box>
        <Box sx={{ p: { xs: 2, md: 4 } }}>{children}</Box>
      </Box>
    </Box>
  );
}
