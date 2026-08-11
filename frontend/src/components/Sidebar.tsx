import { Box, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Typography, Avatar, Divider } from '@mui/material';
import RouteOutlinedIcon from '@mui/icons-material/RouteOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../api/auth';
import AppIcon from './AppIcon';

const LINKS = [
  { label: "Today's Beat", path: '/beat', icon: RouteOutlinedIcon },
  { label: 'Find Outlet', path: '/search', icon: SearchOutlinedIcon },
  { label: 'My Visits', path: '/my-visits', icon: AssignmentOutlinedIcon },
  { label: 'Profile', path: '/profile', icon: PersonOutlineOutlinedIcon },
];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { bdm, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const initials = bdm?.name
    ? bdm.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '';

  return (
    <Drawer open={open} onClose={onClose} anchor="left" ModalProps={{ keepMounted: true }}>
      <Box sx={{ width: 260, height: '100%', display: 'flex', flexDirection: 'column' }} className="safe-top safe-bottom">
        <Box sx={{ px: 2.5, pt: 2, pb: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
          <AppIcon size={26} />
          <Typography variant="subtitle2" fontWeight={800} color="primary.main">
            RE-connect
          </Typography>
        </Box>
        <Box sx={{ p: 2.5, pt: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: '1px solid #EEF0F6' }}>
          <Avatar sx={{ bgcolor: 'primary.main', fontWeight: 700 }}>{initials}</Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography fontWeight={700} noWrap>
              {bdm?.name}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {bdm?.territory} Territory
            </Typography>
          </Box>
        </Box>

        <List sx={{ flex: 1, px: 1.5, pt: 1.5 }}>
          {LINKS.map((l) => {
            const active = location.pathname === l.path;
            const Icon = l.icon;
            return (
              <ListItemButton
                key={l.path}
                selected={active}
                onClick={() => go(l.path)}
                sx={{
                  borderRadius: 2,
                  mb: 0.5,
                  '&.Mui-selected': { bgcolor: 'primary.main', color: '#fff', '& .MuiListItemIcon-root': { color: '#fff' } },
                  '&.Mui-selected:hover': { bgcolor: 'primary.dark' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <Icon fontSize="small" />
                </ListItemIcon>
                <ListItemText primaryTypographyProps={{ fontWeight: 600, fontSize: 14 }}>{l.label}</ListItemText>
              </ListItemButton>
            );
          })}
        </List>

        <Divider />
        <List sx={{ px: 1.5, py: 1 }}>
          <ListItemButton
            sx={{ borderRadius: 2 }}
            onClick={() => {
              onClose();
              logout();
              navigate('/login');
            }}
          >
            <ListItemIcon sx={{ minWidth: 36 }}>
              <LogoutOutlinedIcon fontSize="small" color="error" />
            </ListItemIcon>
            <ListItemText primaryTypographyProps={{ fontWeight: 600, fontSize: 14, color: 'error.main' }}>Sign Out</ListItemText>
          </ListItemButton>
        </List>
      </Box>
    </Drawer>
  );
}
