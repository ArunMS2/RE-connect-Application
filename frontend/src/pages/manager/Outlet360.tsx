import { useEffect, useState } from 'react';
import { Box, Card, CardContent, Typography, Tabs, Tab, Grid, List, ListItem, ListItemText, Divider, CircularProgress, Chip } from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useNavigate, useParams } from 'react-router-dom';
import ManagerShell from '../../components/ManagerShell';
import { HealthChip } from '../../components/StatusChip';
import { Api } from '../../api/client';

export default function Outlet360() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [outlet, setOutlet] = useState<any>(null);
  const [billing, setBilling] = useState<any[]>([]);
  const [visits, setVisits] = useState<{ legacy: any[]; structured: any[] }>({ legacy: [], structured: [] });
  const [tab, setTab] = useState(0);
  const [relationshipSummary, setRelationshipSummary] = useState<string | null>(null);

  useEffect(() => {
    if (!code) return;
    Api.outlet(code).then(setOutlet);
    Api.outletBilling(code).then(setBilling);
    Api.outletVisits(code).then(setVisits);
    setRelationshipSummary(null);
    Api.outletRelationshipSummary(code).then((r) => setRelationshipSummary(r.summary));
  }, [code]);

  if (!outlet) {
    return (
      <ManagerShell title="Outlet 360">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      </ManagerShell>
    );
  }

  const timeline = [
    ...visits.structured.map((v) => ({ type: 'structured', date: v.visit_date, data: v })),
    ...visits.legacy.map((v) => ({ type: 'legacy', date: v.visit_date, data: v })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <ManagerShell title={outlet.name}>
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
            <Box>
              <Typography variant="h6" fontWeight={800}>
                {outlet.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {outlet.town} · {outlet.type} · Owner: {outlet.owner_name} · {outlet.phone}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                BDM: {outlet.bdm?.name || '—'}
              </Typography>
            </Box>
            <HealthChip health={outlet.health} />
          </Box>
        </CardContent>
      </Card>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Overview" />
        <Tab label={`Visits (${timeline.length})`} />
        <Tab label="Billing" />
      </Tabs>

      {tab === 0 && (
        <>
          <Card sx={{ mb: 2, bgcolor: '#F0F3FF', border: '1px solid #E0E7FF' }} elevation={0}>
            <CardContent sx={{ py: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                <AutoAwesomeIcon fontSize="small" color="primary" />
                <Typography variant="body2" fontWeight={700}>
                  AI Relationship Summary
                </Typography>
              </Box>
              {relationshipSummary === null ? (
                <Typography variant="body2" color="text.secondary">
                  Summarising outlet history…
                </Typography>
              ) : (
                <Typography variant="body2">{relationshipSummary}</Typography>
              )}
            </CardContent>
          </Card>
          <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography fontWeight={700} sx={{ mb: 1 }}>
                  Outlet Health
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Last billing: {outlet.lastBillingMonth || 'none on record'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Month-on-month trend: {outlet.trendPct !== null ? `${outlet.trendPct}%` : '—'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Last visit: {outlet.lastVisitDate || 'none on record'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Credit terms: {outlet.is_cod ? 'Cash on Delivery' : `${outlet.credit_days} days`}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Onboarded: {outlet.onboarded_date || '—'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent style={{ height: 220 }}>
                <Typography fontWeight={700} sx={{ mb: 1 }}>
                  Billing Trend
                </Typography>
                <ResponsiveContainer width="100%" height="85%">
                  <LineChart data={billing}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F6" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                    <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                    <Line type="monotone" dataKey="value" stroke="#3B5BFC" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
        </>
      )}

      {tab === 1 && (
        <Card>
          <List disablePadding>
            {timeline.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ p: 3, textAlign: 'center' }}>
                No visits on record for this outlet.
              </Typography>
            )}
            {timeline.map((t, i) => (
              <Box key={i}>
                <ListItem
                  disableGutters
                  sx={{ px: 2, cursor: t.type === 'structured' ? 'pointer' : 'default', '&:hover': t.type === 'structured' ? { bgcolor: '#F8FAFF' } : {} }}
                  onClick={() => t.type === 'structured' && navigate(`/manager/visits/${t.data.id}`)}
                >
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography fontWeight={600}>
                          {t.date} — {t.type === 'structured' ? t.data.bdm_code : t.data.bdm_name}
                        </Typography>
                        {t.type === 'structured' ? (
                          <Chip size="small" label="Logged in app" color="primary" variant="outlined" />
                        ) : (
                          <Chip size="small" label="Legacy log" />
                        )}
                      </Box>
                    }
                    secondary={
                      t.type === 'structured'
                        ? t.data.other_notes || t.data.challenges_notes || 'No notes recorded'
                        : t.data.remarks || t.data.purpose || 'No remarks recorded'
                    }
                  />
                </ListItem>
                {i < timeline.length - 1 && <Divider />}
              </Box>
            ))}
          </List>
        </Card>
      )}

      {tab === 2 && (
        <Card>
          <CardContent style={{ height: 320 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={billing}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F6" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                <Line type="monotone" dataKey="value" stroke="#3B5BFC" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </ManagerShell>
  );
}
