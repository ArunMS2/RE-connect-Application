import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, CircularProgress, Chip, Divider } from '@mui/material';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useParams } from 'react-router-dom';
import BdmShell from '../components/BdmShell';
import { HealthChip } from '../components/StatusChip';
import { Api } from '../api/client';

// A full profile of the outlet — owner, store details, billing trend,
// visit history — separate from the Pre-Visit Brief (which is focused,
// "what do I need to know before I walk in"). This is the deeper
// reference view for when a BDM wants the whole picture.
export default function OutletInfo() {
  const { code } = useParams();
  const [outlet, setOutlet] = useState<any>(null);
  const [billing, setBilling] = useState<any[]>([]);
  const [visits, setVisits] = useState<{ legacy: any[]; structured: any[] }>({ legacy: [], structured: [] });

  useEffect(() => {
    if (!code) return;
    Api.outlet(code).then(setOutlet);
    Api.outletBilling(code).then(setBilling);
    Api.outletVisits(code).then(setVisits);
  }, [code]);

  if (!outlet) {
    return (
      <BdmShell title="Outlet Info" onBack>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      </BdmShell>
    );
  }

  const totalVisits = visits.structured.length + visits.legacy.length;
  const totalOrders = visits.structured.filter((v) => v.order_placed === 'yes').length;
  const totalCollections = visits.structured.reduce((s, v) => s + (v.collection_amount || 0), 0);
  const recentActivity = [
    ...visits.structured.map((v) => ({ date: v.visit_date, text: v.other_notes || v.challenges_notes || 'Visit logged', type: 'structured' })),
    ...visits.legacy.map((v) => ({ date: v.visit_date, text: v.remarks || v.purpose, type: 'legacy' })),
  ]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 5);

  return (
    <BdmShell title="Outlet Info" onBack>
      <Card sx={{ mb: 2, background: 'linear-gradient(135deg, #3B5BFC 0%, #6C82FF 100%)', color: '#fff' }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="h6" fontWeight={800}>
                {outlet.name}
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.9 }}>
                {outlet.type} · {outlet.town}
              </Typography>
            </Box>
            <Chip size="small" label={outlet.health} sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 700 }} />
          </Box>
        </CardContent>
      </Card>

      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent>
          <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Owner & Store Info
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
            <PersonOutlineOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            <Typography variant="body2">{outlet.owner_name || 'Not on record'}</Typography>
          </Box>
          {outlet.phone && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.75 }}>
              <PhoneOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              <Typography variant="body2" component="a" href={`tel:${outlet.phone}`} sx={{ color: 'primary.main' }}>
                {outlet.phone}
              </Typography>
            </Box>
          )}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.75 }}>
            <CalendarTodayOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            <Typography variant="body2">Onboarded {outlet.onboarded_date || 'unknown'}</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.75 }}>
            <CreditCardOutlinedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            <Typography variant="body2">{outlet.is_cod ? 'Cash on Delivery' : `${outlet.credit_days} day credit terms`}</Typography>
          </Box>
        </CardContent>
      </Card>

      <Card variant="outlined" sx={{ mb: 2, borderColor: '#EEF0F6' }}>
        <CardContent>
          <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Billing Trend
          </Typography>
          {billing.length > 1 ? (
            <Box sx={{ height: 150, mt: 1 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={billing}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F6" />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} width={38} />
                  <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
                  <Line type="monotone" dataKey="value" stroke="#3B5BFC" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              No billing history on record.
            </Typography>
          )}
        </CardContent>
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mb: 2 }}>
        <StatBox label="Total Visits" value={totalVisits} />
        <StatBox label="Orders" value={totalOrders} />
        <StatBox label="Collected" value={`₹${(totalCollections / 1000).toFixed(0)}K`} />
      </Box>

      <Card variant="outlined" sx={{ borderColor: '#EEF0F6' }}>
        <CardContent>
          <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Recent Activity
          </Typography>
          {recentActivity.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              No visits on record for this outlet yet.
            </Typography>
          ) : (
            recentActivity.map((a, i) => (
              <Box key={i}>
                <Box sx={{ py: 1 }}>
                  <Typography variant="caption" color="text.secondary">
                    {a.date}
                  </Typography>
                  <Typography variant="body2">{a.text}</Typography>
                </Box>
                {i < recentActivity.length - 1 && <Divider />}
              </Box>
            ))
          )}
        </CardContent>
      </Card>
    </BdmShell>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <Box sx={{ bgcolor: '#fff', border: '1px solid #EEF0F6', borderRadius: 2.5, py: 1.25, textAlign: 'center' }}>
      <Typography variant="h6" fontWeight={800} color="primary.main">
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
        {label}
      </Typography>
    </Box>
  );
}
