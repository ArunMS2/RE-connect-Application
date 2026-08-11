import { useEffect, useState } from 'react';
import { Box, Grid, Card, CardContent, Typography, Chip, CircularProgress, List, ListItem, ListItemText, Divider } from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useNavigate } from 'react-router-dom';
import ManagerShell from '../../components/ManagerShell';
import { Api } from '../../api/client';

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="caption" color="text.secondary" fontWeight={600}>
          {label}
        </Typography>
        <Typography variant="h4" fontWeight={800} sx={{ mt: 0.5 }}>
          {value}
        </Typography>
        {sub && (
          <Typography variant="caption" color="text.secondary">
            {sub}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

const OUTCOME_LABELS: Record<string, string> = {
  order_placed: 'Order Placed',
  collection_received: 'Collection Received',
  followup_required: 'Follow up Required',
  owner_not_available: 'Owner Not Available',
  no_action: 'No Action / Other',
  escalation_required: 'Escalation Required',
};

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    Api.dashboard().then(setData);
  }, []);

  if (!data) {
    return (
      <ManagerShell title="Dashboard">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      </ManagerShell>
    );
  }

  return (
    <ManagerShell title="Dashboard" actions={<Typography variant="body2" color="text.secondary">{data.date}</Typography>}>
      {data.aiSummary && (
        <Card sx={{ mb: 3, bgcolor: '#F0F3FF', border: '1px solid #E0E7FF' }} elevation={0}>
          <CardContent sx={{ py: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
              <AutoAwesomeIcon fontSize="small" color="primary" />
              <Typography variant="body2" fontWeight={700}>
                AI Daily Summary
              </Typography>
            </Box>
            <Typography variant="body2">{data.aiSummary}</Typography>
          </CardContent>
        </Card>
      )}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}>
          <StatCard label="Today's Visits — Completed" value={data.todaysVisits.completed} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard label="Today's Visits — Pending" value={data.todaysVisits.pending} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard label="Dormant Outlets" value={data.dormantOutlets} sub={`of ${data.totalOutlets} total`} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard label="Open Follow-ups" value={data.openFollowUps} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard label="Collections Today" value={`₹${(data.collectionsToday / 100000).toFixed(2)}L`} />
        </Grid>
        <Grid item xs={6} md={3}>
          <StatCard label="Orders Today" value={`₹${(data.ordersToday / 100000).toFixed(2)}L`} />
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <Typography fontWeight={700} sx={{ mb: 1 }}>
            Recent Visits
          </Typography>
          {data.recentVisits.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
              No visits completed yet. Once BDMs clock out of a visit, it will show up here.
            </Typography>
          ) : (
            <List disablePadding>
              {data.recentVisits.map((v: any, i: number) => (
                <Box key={v.id}>
                  <ListItem
                    disableGutters
                    sx={{ cursor: 'pointer', '&:hover': { bgcolor: '#F8FAFF' } }}
                    onClick={() => navigate(`/manager/visits/${v.id}`)}
                  >
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography fontWeight={600}>{v.outlet}</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {v.duration_mins} min
                          </Typography>
                        </Box>
                      }
                      secondary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.5 }}>
                          <Typography variant="caption" color="text.secondary">
                            {v.bdm} · {v.visit_date}
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 0.5 }}>
                            {v.outcome.map((o: string) => (
                              <Chip key={o} size="small" label={OUTCOME_LABELS[o] || o} />
                            ))}
                          </Box>
                        </Box>
                      }
                    />
                  </ListItem>
                  {i < data.recentVisits.length - 1 && <Divider />}
                </Box>
              ))}
            </List>
          )}
        </CardContent>
      </Card>
    </ManagerShell>
  );
}
