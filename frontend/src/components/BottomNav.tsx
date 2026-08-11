import { Box, ButtonBase, Typography } from '@mui/material';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import AddIcon from '@mui/icons-material/Add';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import { useLocation, useNavigate } from 'react-router-dom';

const LEFT_TABS = [
  { label: 'Dashboard', path: '/beat', icon: DashboardOutlinedIcon },
  { label: 'Outlets', path: '/search', icon: StorefrontOutlinedIcon },
];
const RIGHT_TABS = [
  { label: 'Visits', path: '/my-visits', icon: AssignmentOutlinedIcon },
  { label: 'Profile', path: '/profile', icon: PersonOutlineOutlinedIcon },
];

function NavButton({ path, label, icon: Icon, active, onClick }: any) {
  return (
    <ButtonBase onClick={onClick} sx={{ flex: 1, py: 1, display: 'flex', flexDirection: 'column', gap: 0.3 }}>
      <Icon sx={{ fontSize: 22, color: active ? 'primary.main' : '#94A3B8' }} />
      <Typography variant="caption" sx={{ fontSize: 10.5, fontWeight: active ? 700 : 500, color: active ? 'primary.main' : '#94A3B8' }}>
        {label}
      </Typography>
    </ButtonBase>
  );
}

// Center "+" is a raised shortcut into starting the next visit — jumps to
// Find Outlet, the fastest path to picking any outlet and starting.
export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <Box
      className="safe-bottom"
      sx={{
        position: 'sticky',
        bottom: 0,
        display: 'flex',
        alignItems: 'flex-end',
        bgcolor: '#fff',
        borderTop: '1px solid #EEF0F6',
        zIndex: 6,
        px: 0.5,
      }}
    >
      {LEFT_TABS.map((t) => (
        <NavButton key={t.path} {...t} active={location.pathname === t.path} onClick={() => navigate(t.path)} />
      ))}

      <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', position: 'relative' }}>
        <ButtonBase
          onClick={() => navigate('/search')}
          sx={{
            position: 'absolute',
            bottom: 14,
            width: 50,
            height: 50,
            borderRadius: '50%',
            bgcolor: 'primary.main',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 6px 16px rgba(59,91,252,0.4)',
            border: '4px solid #fff',
          }}
        >
          <AddIcon sx={{ color: '#fff', fontSize: 26 }} />
        </ButtonBase>
      </Box>

      {RIGHT_TABS.map((t) => (
        <NavButton key={t.path} {...t} active={location.pathname === t.path} onClick={() => navigate(t.path)} />
      ))}
    </Box>
  );
}
