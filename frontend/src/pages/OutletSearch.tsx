import { useEffect, useState } from 'react';
import { Box, TextField, InputAdornment, Card, CardActionArea, Typography, CircularProgress, ToggleButtonGroup, ToggleButton } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';
import BdmShell from '../components/BdmShell';
import BottomNav from '../components/BottomNav';
import { HealthChip } from '../components/StatusChip';
import { Api, Outlet } from '../api/client';
import { useAuth } from '../api/auth';

export default function OutletSearch() {
  const { bdm } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!bdm) return;
    const params: Record<string, string> = {};
    if (scope === 'mine') params.bdm = bdm.bdm_code;
    if (search.trim()) params.search = search.trim();
    if (!search.trim() && scope === 'all') return; // avoid dumping all 800 rows with no query
    setLoading(true);
    const t = setTimeout(() => {
      Api.outlets(params).then((d) => {
        setOutlets(d.outlets.slice(0, 40));
        setLoading(false);
      });
    }, 250);
    return () => clearTimeout(t);
  }, [bdm, search, scope]);

  if (!bdm) return null;

  return (
    <BdmShell title="Find Outlet" subtitle="Start a visit outside today's beat" bottomNav={<BottomNav />}>
      <TextField
        fullWidth
        placeholder="Search by outlet, owner or phone"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
        sx={{ mb: 1.5 }}
      />
      <ToggleButtonGroup exclusive size="small" value={scope} onChange={(_, v) => v && setScope(v)} sx={{ mb: 2 }}>
        <ToggleButton value="mine">My Territory</ToggleButton>
        <ToggleButton value="all">All Outlets</ToggleButton>
      </ToggleButtonGroup>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={26} />
        </Box>
      ) : outlets.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
          {scope === 'all' && !search ? 'Type to search across all outlets.' : 'No outlets match.'}
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {outlets.map((o) => (
            <Card key={o.outlet_code} variant="outlined" sx={{ borderColor: '#EEF0F6' }}>
              <CardActionArea sx={{ p: 1.5 }} onClick={() => navigate(`/brief/${o.outlet_code}`)}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Box>
                    <Typography fontWeight={700}>{o.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {o.type} · {o.town} {o.bdm_name && scope === 'all' ? `· usually ${o.bdm_name}` : ''}
                    </Typography>
                  </Box>
                  <HealthChip health={o.health || 'Unknown'} />
                </Box>
              </CardActionArea>
            </Card>
          ))}
        </Box>
      )}
    </BdmShell>
  );
}
