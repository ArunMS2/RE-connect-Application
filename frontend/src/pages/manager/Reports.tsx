import { useEffect, useState } from 'react';
import { Box, Card, CardContent, Typography, Grid, CircularProgress, Chip } from '@mui/material';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import ManagerShell from '../../components/ManagerShell';
import { Api } from '../../api/client';

const HEALTH_COLORS: Record<string, string> = { Healthy: '#16A34A', 'Needs Attention': '#F59E0B', Dormant: '#DC2626' };

export default function Reports() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    Api.reports().then(setData);
  }, []);

  if (!data) {
    return (
      <ManagerShell title="Reports">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      </ManagerShell>
    );
  }

  const pieData = Object.entries(data.healthDistribution).map(([name, value]) => ({ name, value }));

  return (
    <ManagerShell title="Reports">
      <Grid container spacing={2}>
        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                Outlet Health Distribution
              </Typography>
              <Box sx={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={(e: any) => `${e.name}: ${e.value}`}>
                      {pieData.map((entry: any) => (
                        <Cell key={entry.name} fill={HEALTH_COLORS[entry.name] || '#94A3B8'} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                BDM Productivity (All-Time Completed Visits)
              </Typography>
              <Box sx={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.bdmLeaderboard} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F6" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={90} />
                    <Tooltip />
                    <Bar dataKey="visits" fill="#3B5BFC" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                Outlets Needing Attention Most (Billing Down 25%+)
              </Typography>
              {data.decliningOutlets.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                  No outlets currently showing a significant billing decline.
                </Typography>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {data.decliningOutlets.map((o: any, i: number) => (
                    <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 0.75, borderBottom: i < data.decliningOutlets.length - 1 ? '1px solid #EEF0F6' : 'none' }}>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>
                          {o.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {o.town}
                        </Typography>
                      </Box>
                      <Chip size="small" label={`${o.trendPct}%`} color="error" variant="outlined" />
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </ManagerShell>
  );
}
