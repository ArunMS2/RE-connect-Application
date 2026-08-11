import { useState } from 'react';
import { Box, TextField, Button, Typography, Alert, ToggleButtonGroup, ToggleButton, IconButton, InputAdornment } from '@mui/material';
import PhoneIphoneOutlinedIcon from '@mui/icons-material/PhoneIphoneOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import AppIcon from '../components/AppIcon';
import { useNavigate } from 'react-router-dom';
import { Api } from '../api/client';
import { useAuth } from '../api/auth';

// A bottom-sheet login pattern — full-bleed hero up top, white sheet
// curving up from the bottom to hold the form. Reads as a real mobile app
// splash/login rather than a card floating on a page.
export default function Login() {
  const [role, setRole] = useState<'BDM' | 'Manager'>('BDM');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await Api.login(phone, password);
      login(res.role, res.role === 'bdm' ? res.user : null);
      navigate(res.role === 'manager' ? '/manager/dashboard' : '/beat');
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: '#2A44D6' }}>
      {/* Hero */}
      <Box
        sx={{
          flex: '0 0 auto',
          pt: { xs: 7, sm: 9 },
          pb: 8,
          px: 3,
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(160deg, #4C6EFF 0%, #2A44D6 100%)',
          textAlign: 'center',
        }}
      >
        <Box aria-hidden sx={{ position: 'absolute', top: -40, left: -30, width: 160, height: 160, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.08)' }} />
        <Box aria-hidden sx={{ position: 'absolute', bottom: -60, right: -40, width: 200, height: 200, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.06)' }} />
        <Box sx={{ position: 'relative', filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.25))', display: 'inline-block' }}>
          <AppIcon size={72} />
        </Box>
        <Typography variant="h5" fontWeight={800} sx={{ color: '#fff', mt: 2 }}>
          RE-connect
        </Typography>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)', mt: 0.5 }}>
          Smarter Visits. Stronger Relationships.
        </Typography>
      </Box>

      {/* Sheet */}
      <Box
        sx={{
          flex: 1,
          bgcolor: '#fff',
          borderTopLeftRadius: 32,
          borderTopRightRadius: 32,
          mt: -4,
          px: 3,
          pt: 4,
          pb: 3,
          display: 'flex',
          flexDirection: 'column',
          maxWidth: 460,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 0.5 }}>
          Welcome back
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Sign in to continue to your visits.
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <ToggleButtonGroup
          exclusive
          fullWidth
          value={role}
          onChange={(_, v) => v && setRole(v)}
          sx={{
            mb: 2.5,
            bgcolor: '#F4F6FB',
            borderRadius: 2.5,
            p: 0.5,
            '& .MuiToggleButton-root': {
              border: 'none',
              borderRadius: 2,
              fontWeight: 700,
              color: 'text.secondary',
              '&.Mui-selected': { bgcolor: '#fff', color: 'primary.main', boxShadow: '0 1px 4px rgba(15,23,42,0.1)' },
              '&.Mui-selected:hover': { bgcolor: '#fff' },
            },
          }}
        >
          <ToggleButton value="BDM">BDM</ToggleButton>
          <ToggleButton value="Manager">Manager</ToggleButton>
        </ToggleButtonGroup>

        <TextField
          fullWidth
          label="Mobile Number"
          placeholder={role === 'BDM' ? 'Enter mobile number' : "Enter 'manager'"}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          sx={{ mb: 2 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <PhoneIphoneOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              </InputAdornment>
            ),
          }}
        />
        <TextField
          fullWidth
          type={showPassword ? 'text' : 'password'}
          label="Password"
          placeholder="Enter password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && phone && password && submit()}
          sx={{ mb: 1 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <LockOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setShowPassword((s) => !s)} edge="end">
                  {showPassword ? <VisibilityOffOutlinedIcon fontSize="small" /> : <VisibilityOutlinedIcon fontSize="small" />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 3 }}>
          <Typography variant="body2" color="primary.main" fontWeight={600} sx={{ cursor: 'pointer' }}>
            Forgot Password?
          </Typography>
        </Box>

        <Button fullWidth variant="contained" size="large" onClick={submit} disabled={loading || !phone || !password} sx={{ py: 1.4, fontSize: 16 }}>
          {loading ? 'Signing in…' : 'Login'}
        </Button>

        <Box sx={{ mt: 3, p: 2, bgcolor: '#F4F6FB', borderRadius: 2 }}>
          <Typography variant="caption" color="text.secondary" component="div">
            Demo access — BDM: any phone from bdms.csv (e.g. 6302394524) / password <b>bdm1234</b>.
            <br />
            Manager: phone <b>manager</b> / password <b>manager123</b>.
          </Typography>
        </Box>

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 'auto', pt: 3 }}>
          v1.0.0 · Powered by RE-connect
        </Typography>
      </Box>
    </Box>
  );
}
