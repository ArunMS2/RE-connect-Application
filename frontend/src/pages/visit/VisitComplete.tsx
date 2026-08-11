import { useEffect, useState } from 'react';
import { Box, Typography, Button, CircularProgress } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useNavigate, useParams } from 'react-router-dom';
import BdmShell from '../../components/BdmShell';
import { Api, VisitSession } from '../../api/client';

export default function VisitComplete() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [visit, setVisit] = useState<VisitSession | null>(null);
  const [outletName, setOutletName] = useState('');

  useEffect(() => {
    if (!id) return;
    Api.getVisit(Number(id)).then(async (v) => {
      setVisit(v);
      const outlet = await Api.outlet(v.outlet_code);
      setOutletName(outlet.name);
    });
  }, [id]);

  if (!visit) {
    return (
      <BdmShell title="Visit Complete">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      </BdmShell>
    );
  }

  const clockIn = visit.clock_in_at ? new Date(visit.clock_in_at + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
  const clockOut = visit.clock_out_at ? new Date(visit.clock_out_at + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <BdmShell title={outletName || 'Visit Completed'}>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', pt: 4 }}>
        <CheckCircleIcon sx={{ fontSize: 72, color: 'success.main', mb: 2 }} />
        <Typography variant="h5" fontWeight={800}>
          Visit Completed Successfully!
        </Typography>

        <Box sx={{ mt: 3, display: 'flex', gap: 3 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Visit Duration
            </Typography>
            <Typography fontWeight={700}>
              {clockIn} – {clockOut}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              ({visit.duration_mins} min)
            </Typography>
          </Box>
        </Box>

        {visit.next_visit_required === 'yes' && visit.next_visit_date && (
          <Box sx={{ mt: 3, bgcolor: '#F0F3FF', borderRadius: 2, p: 2, width: '100%' }}>
            <Typography variant="caption" color="text.secondary">
              Next Visit Confirmed
            </Typography>
            <Typography fontWeight={700}>
              {visit.next_visit_date}
              {visit.next_visit_purpose ? ` · ${visit.next_visit_purpose}` : ''}
            </Typography>
          </Box>
        )}

        <Typography sx={{ mt: 4 }} fontWeight={600}>
          Thank you!
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
          You have completed this visit.
        </Typography>

        <Button fullWidth variant="contained" size="large" onClick={() => navigate('/beat')}>
          Back to Beat
        </Button>
      </Box>
    </BdmShell>
  );
}
