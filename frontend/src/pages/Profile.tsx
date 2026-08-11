import { useEffect, useState } from 'react';
import { Box, Card, CardContent, Typography, Avatar, Button, Divider, List, ListItemButton, ListItemText, ListItemIcon, Snackbar } from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useNavigate } from 'react-router-dom';
import BdmShell from '../components/BdmShell';
import BottomNav from '../components/BottomNav';
import { Api } from '../api/client';
import { useAuth } from '../api/auth';

export default function Profile() {
  const { bdm, logout } = useAuth();
  const navigate = useNavigate();
  const [beatStats, setBeatStats] = useState<{ planned: number; completed: number } | null>(null);
  const [notice, setNotice] = useState(false);

  useEffect(() => {
    if (!bdm) return;
    Api.beat(bdm.bdm_code).then((b) => setBeatStats({ planned: b.planned.length, completed: b.completed.length }));
  }, [bdm]);

  if (!bdm) return null;

  const initials = bdm.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <BdmShell title="Profile" bottomNav={<BottomNav />}>
      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ width: 56, height: 56, bgcolor: 'primary.main', fontWeight: 700 }}>{initials}</Avatar>
          <Box>
            <Typography fontWeight={700}>{bdm.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {bdm.territory} Territory
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {bdm.phone}
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {beatStats && (
        <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
          <CardContent sx={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
            <Box>
              <Typography variant="h5" fontWeight={800}>
                {beatStats.completed}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Completed today
              </Typography>
            </Box>
            <Divider orientation="vertical" flexItem />
            <Box>
              <Typography variant="h5" fontWeight={800}>
                {beatStats.planned}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Planned remaining
              </Typography>
            </Box>
          </CardContent>
        </Card>
      )}

      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent>
          <Typography variant="body2" color="text.secondary">
            Joined {bdm.joined_date}
          </Typography>
        </CardContent>
      </Card>

      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <List disablePadding>
          {[
            { icon: <LockOutlinedIcon fontSize="small" />, label: 'Change Password' },
            { icon: <SettingsOutlinedIcon fontSize="small" />, label: 'App Settings' },
            { icon: <HelpOutlineOutlinedIcon fontSize="small" />, label: 'Help & Support' },
            { icon: <InfoOutlinedIcon fontSize="small" />, label: 'About App' },
          ].map((row) => (
            <ListItemButton key={row.label} onClick={() => setNotice(true)} divider>
              <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}>{row.icon}</ListItemIcon>
              <ListItemText primary={row.label} primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }} />
              <ChevronRightIcon fontSize="small" sx={{ color: 'text.disabled' }} />
            </ListItemButton>
          ))}
        </List>
      </Card>

      <Button
        fullWidth
        variant="outlined"
        color="error"
        onClick={() => {
          logout();
          navigate('/login');
        }}
      >
        Sign Out
      </Button>

      <Snackbar
        open={notice}
        autoHideDuration={2000}
        onClose={() => setNotice(false)}
        message="Not wired up in this build — everything here is demo scaffolding."
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: 78 }}
      />
    </BdmShell>
  );
}
