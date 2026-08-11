import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TextField,
  ToggleButtonGroup,
  ToggleButton,
  CircularProgress,
  InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';
import ManagerShell from '../../components/ManagerShell';
import { HealthChip } from '../../components/StatusChip';
import { Api, Outlet } from '../../api/client';

export default function OutletsList() {
  const [outlets, setOutlets] = useState<Outlet[]>([]);
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState('All');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (health !== 'All') params.health = health;
    if (search) params.search = search;
    const t = setTimeout(() => {
      Api.outlets(params).then((d) => {
        setOutlets(d.outlets);
        setLoading(false);
      });
    }, 250);
    return () => clearTimeout(t);
  }, [health, search]);

  return (
    <ManagerShell title="Outlets">
      <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          size="small"
          placeholder="Search outlet / owner / phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
          sx={{ minWidth: 280 }}
        />
        <ToggleButtonGroup exclusive size="small" value={health} onChange={(_, v) => v && setHealth(v)}>
          <ToggleButton value="All">All</ToggleButton>
          <ToggleButton value="Healthy">Healthy</ToggleButton>
          <ToggleButton value="Needs Attention">Needs Attention</ToggleButton>
          <ToggleButton value="Dormant">Dormant</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Card>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Outlet</TableCell>
                <TableCell>Health</TableCell>
                <TableCell>Last Billing</TableCell>
                <TableCell>Last Visit</TableCell>
                <TableCell>BDM</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {outlets.slice(0, 200).map((o) => (
                <TableRow key={o.outlet_code} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/manager/outlets/${o.outlet_code}`)}>
                  <TableCell>
                    <Box sx={{ fontWeight: 600 }}>{o.name}</Box>
                    <Box sx={{ fontSize: 12, color: 'text.secondary' }}>
                      {o.type} · {o.town}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <HealthChip health={o.health || 'Unknown'} />
                  </TableCell>
                  <TableCell>{o.lastBillingMonth || '—'}</TableCell>
                  <TableCell>{o.lastVisitDate || '—'}</TableCell>
                  <TableCell>{o.bdm_name || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </ManagerShell>
  );
}
