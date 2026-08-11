import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardActionArea, CardContent, Button, Tabs, Tab, CircularProgress, Chip } from '@mui/material';
import PlayCircleIcon from '@mui/icons-material/PlayCircleOutline';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useNavigate } from 'react-router-dom';
import BdmShell from '../components/BdmShell';
import BottomNav from '../components/BottomNav';
import { healthColor } from '../theme/theme';
import { Api, Outlet, VisitSession, DaySummary } from '../api/client';
import { useAuth } from '../api/auth';

// A flat "High Priority" label doesn't tell the BDM anything actionable.
// Show the actual reason — same data already computed for outlet health —
// so the BDM knows *why* this outlet needs attention today.
function ReasonChip({ outlet }: { outlet: Outlet }) {
  let reason = 'On track';
  if (outlet.health === 'Dormant') reason = 'No recent billing';
  else if (outlet.trendPct !== null && outlet.trendPct !== undefined && outlet.trendPct <= -20) reason = `Billing down ${Math.abs(outlet.trendPct)}%`;
  else if (outlet.health === 'Needs Attention' && outlet.lastVisitDate) reason = 'Long gap since visit';
  else if (outlet.health === 'Needs Attention') reason = 'No visit on record';
  const c = healthColor(outlet.health || 'Unknown');
  return <Chip size="small" label={reason} sx={{ bgcolor: c.bg, color: c.color, fontWeight: 600, fontSize: 11 }} />;
}

export default function TodaysBeat() {
  const { bdm } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [daySummary, setDaySummary] = useState<DaySummary | null>(null);
  const [planned, setPlanned] = useState<Outlet[]>([]);
  const [plannedTotal, setPlannedTotal] = useState(0);
  const [completed, setCompleted] = useState<Outlet[]>([]);
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<VisitSession | null>(null);
  const [activeOutletName, setActiveOutletName] = useState('');

  useEffect(() => {
    if (!bdm) return;
    (async () => {
      const [beat, activeVisit] = await Promise.all([Api.beat(bdm.bdm_code), Api.activeVisit(bdm.bdm_code)]);
      setPlanned(beat.planned);
      setPlannedTotal(beat.plannedTotal);
      setCompleted(beat.completed);
      setDate(beat.date);
      setLoading(false);
      Api.daySummary(bdm.bdm_code).then(setDaySummary);
      // Unlike a hard redirect, surface an in-progress visit as a resumable
      // card — a real BDM may have stepped away without finishing it, and
      // should still be able to see the rest of their beat.
      if (activeVisit) {
        setActive(activeVisit);
        const outlet = await Api.outlet(activeVisit.outlet_code);
        setActiveOutletName(outlet.name);
      }
    })();
  }, [bdm]);

  if (!bdm) return null;

  const list = tab === 0 ? planned : completed;
  // plannedTotal is the uncapped remaining count from the backend — using
  // it (not planned.length, which is pinned at 10 for display) keeps
  // Total stable as visits complete during the day instead of inflating
  // every time a completed outlet gets backfilled in the shown list.
  const inProgressCount = active ? 1 : 0;
  const pendingCount = Math.max(0, plannedTotal - inProgressCount);
  const totalCount = plannedTotal + completed.length;

  return (
    <BdmShell title={`Good Morning, ${bdm.name.split(' ')[0]} 👋`} subtitle={date} bottomNav={<BottomNav />}>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1, mb: 2 }}>
        {[
          { label: 'Total', value: totalCount, color: 'primary.main' },
          { label: 'Completed', value: completed.length, color: 'success.main' },
          { label: 'In Progress', value: inProgressCount, color: 'warning.main' },
          { label: 'Pending', value: pendingCount, color: 'text.primary' },
        ].map((s) => (
          <Box
            key={s.label}
            sx={{ bgcolor: '#fff', border: '1px solid #EEF0F6', borderRadius: 2.5, py: 1.25, textAlign: 'center' }}
          >
            <Typography variant="h6" fontWeight={800} color={s.color as any}>
              {s.value}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
              {s.label}
            </Typography>
          </Box>
        ))}
      </Box>

      {active && (
        <Card sx={{ mb: 2, bgcolor: '#0B5CFF', color: '#fff' }}>
          <CardActionArea onClick={() => navigate(`/visit/${active.id}/steps`)}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <PlayCircleIcon />
              <Box>
                <Typography fontWeight={700}>Resume visit — {activeOutletName}</Typography>
                <Typography variant="caption" sx={{ opacity: 0.85 }}>
                  Clocked in, not yet completed. Tap to continue.
                </Typography>
              </Box>
            </CardContent>
          </CardActionArea>
        </Card>
      )}

      {daySummary && daySummary.visitCount > 0 && (
        <Card
          sx={{
            mb: 2.5,
            background: 'linear-gradient(135deg, #3B5BFC 0%, #6C82FF 100%)',
            color: '#fff',
            boxShadow: '0 8px 20px rgba(59,91,252,0.25)',
          }}
        >
          <CardContent sx={{ py: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1 }}>
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  bgcolor: 'rgba(255,255,255,0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <AutoAwesomeIcon fontSize="small" sx={{ color: '#fff' }} />
              </Box>
              <Typography variant="body2" fontWeight={700}>
                AI Summary — Today's Work
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ opacity: 0.95, lineHeight: 1.5 }}>
              {daySummary.summary}
            </Typography>
          </CardContent>
        </Card>
      )}

      <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
        Today's Visit Plan
      </Typography>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label={`Planned (${planned.length})`} />
        <Tab label={`Completed (${completed.length})`} />
      </Tabs>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      ) : list.length === 0 ? (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
          {tab === 0 ? 'No planned visits left for today.' : 'No visits completed yet today.'}
        </Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {list.map((o, i) => (
            <Card key={o.outlet_code} variant="outlined" sx={{ borderColor: '#EEF0F6' }}>
              <CardActionArea
                sx={{ p: 1.75 }}
                onClick={() => {
                  if (tab !== 0) {
                    if (o.visitId) navigate(`/visit/${o.visitId}/details`);
                    return;
                  }
                  if (active) navigate(`/visit/${active.id}/steps`);
                  else navigate(`/brief/${o.outlet_code}`);
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box sx={{ display: 'flex', gap: 1.5 }}>
                    <Box
                      sx={{
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        bgcolor: '#EEF1FA',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 13,
                        fontWeight: 700,
                        color: 'primary.main',
                        flexShrink: 0,
                      }}
                    >
                      {i + 1}
                    </Box>
                    <Box>
                      <Typography fontWeight={700}>{o.name}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {o.type} · {o.town}
                      </Typography>
                    </Box>
                  </Box>
                  {tab === 0 && <ReasonChip outlet={o} />}
                </Box>
              </CardActionArea>
            </Card>
          ))}
        </Box>
      )}

      {tab === 0 && planned.length > 0 && (
        <Box sx={{ mt: 3 }}>
          <Button
            fullWidth
            variant="contained"
            size="large"
            disabled={!!active}
            onClick={() => navigate(`/brief/${planned[0].outlet_code}`)}
          >
            {active ? 'Finish current visit to continue' : 'Start Next Visit'}
          </Button>
        </Box>
      )}
    </BdmShell>
  );
}
