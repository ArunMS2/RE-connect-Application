import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, Button, Divider, CircularProgress, Chip, Alert } from '@mui/material';
import PhoneIcon from '@mui/icons-material/PhoneOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useNavigate, useParams } from 'react-router-dom';
import BdmShell from '../components/BdmShell';
import { HealthChip } from '../components/StatusChip';
import { Api, VisitSession } from '../api/client';
import { useAuth } from '../api/auth';

export default function PreVisitBrief() {
  const { outletCode } = useParams();
  const { bdm } = useAuth();
  const navigate = useNavigate();
  const [brief, setBrief] = useState<any>(null);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [starting, setStarting] = useState(false);
  const [activeElsewhere, setActiveElsewhere] = useState<VisitSession | null>(null);

  useEffect(() => {
    if (!bdm || !outletCode) return;
    Api.brief(bdm.bdm_code, outletCode).then(setBrief);
    Api.activeVisit(bdm.bdm_code).then((v) => {
      if (v && v.outlet_code !== outletCode) setActiveElsewhere(v);
    });
    Api.outletBilling(outletCode).then(setTrendData);
  }, [bdm, outletCode]);

  if (!brief || !bdm) {
    return (
      <BdmShell title="Pre-Visit Brief" onBack>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      </BdmShell>
    );
  }

  const { outlet, health, billing, lastVisit, lastDiscussion, openFollowUps, suggestedFocus } = brief;

  const startVisit = () => {
    navigate(`/visit/start/${outlet.outlet_code}`);
  };

  return (
    <BdmShell title="Pre-Visit Brief" onBack>
      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="h6" fontWeight={800}>
                {outlet.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {outlet.type} · {outlet.town}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Owner: {outlet.owner_name}
              </Typography>
            </Box>
            <HealthChip health={health.health} />
          </Box>
          {outlet.phone && (
            <Button startIcon={<PhoneIcon fontSize="small" />} size="small" sx={{ mt: 1 }} href={`tel:${outlet.phone}`}>
              {outlet.phone}
            </Button>
          )}
          <Button
            startIcon={<InfoOutlinedIcon fontSize="small" />}
            size="small"
            sx={{ mt: 1, ml: 1 }}
            onClick={() => navigate(`/outlet/${outlet.outlet_code}`)}
          >
            Full Outlet Info
          </Button>
        </CardContent>
      </Card>

      <SectionLabel>Billing Trend</SectionLabel>
      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent sx={{ pb: 1 }}>
          {trendData.length > 1 ? (
            <Box sx={{ height: 140 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F6" />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} width={38} />
                  <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                  <Line type="monotone" dataKey="value" stroke="#3B5BFC" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
              Not enough billing history for a trend chart yet.
            </Typography>
          )}
          <Box sx={{ display: 'flex', justifyContent: 'space-around', pt: 1, borderTop: trendData.length > 1 ? '1px solid #EEF0F6' : 'none' }}>
            {billing.map((b: any) => (
              <Box key={b.month} sx={{ textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary">
                  {b.month}
                </Typography>
                <Typography fontWeight={700}>₹{(b.value / 1000).toFixed(0)}K</Typography>
              </Box>
            ))}
            {health.trendPct !== null && (
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary">
                  Trend
                </Typography>
                <Typography fontWeight={700} color={health.trendPct < 0 ? 'error.main' : 'success.main'}>
                  {health.trendPct > 0 ? '+' : ''}
                  {health.trendPct}%
                </Typography>
              </Box>
            )}
          </Box>
        </CardContent>
      </Card>

      <SectionLabel>Last Visit</SectionLabel>
      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent>
          {lastVisit ? (
            <>
              <Typography fontWeight={600}>{lastVisit.date}</Typography>
              <Typography variant="body2" color="text.secondary">
                Purpose: {lastVisit.purpose}
              </Typography>
            </>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No visit on record.
            </Typography>
          )}
        </CardContent>
      </Card>

      <SectionLabel>Last Discussion</SectionLabel>
      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent>
          <Typography variant="body2" color={lastDiscussion ? 'text.primary' : 'text.secondary'}>
            {lastDiscussion || 'Nothing on record from the last visit.'}
          </Typography>
          {openFollowUps.length > 0 && (
            <>
              <Divider sx={{ my: 1.5 }} />
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                Open follow-ups
              </Typography>
              {openFollowUps.map((f: string, i: number) => (
                <Chip key={i} label={f} size="small" sx={{ mr: 0.5, mb: 0.5 }} />
              ))}
            </>
          )}
        </CardContent>
      </Card>

      <SectionLabel>Today's Suggested Focus</SectionLabel>
      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent>
          {suggestedFocus.map((f: string, i: number) => (
            <Typography key={i} variant="body2" sx={{ mb: 0.5 }}>
              • {f}
            </Typography>
          ))}
        </CardContent>
      </Card>

      <Box sx={{ height: 8 }} />
      <Box sx={{ position: 'sticky', bottom: 8 }}>
        {activeElsewhere ? (
          <>
            <Alert severity="warning" sx={{ mb: 1.5 }}>
              You have a visit already in progress at another outlet. Finish or resume it before starting a new one.
            </Alert>
            <Button fullWidth variant="contained" size="large" onClick={() => navigate(`/visit/${activeElsewhere.id}/steps`)}>
              Resume In-Progress Visit
            </Button>
          </>
        ) : (
          <Button fullWidth variant="contained" size="large" onClick={startVisit} disabled={starting}>
            {starting ? 'Starting…' : 'Start Visit'}
          </Button>
        )}
      </Box>
    </BdmShell>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1, ml: 0.5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
      {children}
    </Typography>
  );
}
