import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, Button, CircularProgress, List, ListItem, ListItemIcon, ListItemText } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { useNavigate, useParams } from 'react-router-dom';
import BdmShell from '../../components/BdmShell';
import { Api, VisitSession } from '../../api/client';

export default function VisitCompleteness() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [visit, setVisit] = useState<VisitSession | null>(null);
  const [outletName, setOutletName] = useState('');
  const [clockingOut, setClockingOut] = useState(false);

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
      <BdmShell title="Completeness Check" onBack>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      </BdmShell>
    );
  }

  // Only applicable items count toward completeness — optional sections
  // (e.g. collection when nothing was collected) never block clock-out.
  const items = (visit.completeness || []).filter((c) => c.applicable !== false);
  const donePct = items.length ? Math.round((items.filter((c) => c.done).length / items.length) * 100) : 100;

  const clockOut = async () => {
    setClockingOut(true);
    try {
      await Api.clockOut(visit.id, {
        outcome_json: visit.outcome_json,
        outcome_notes: visit.outcome_notes || undefined,
        next_followup_date: visit.next_followup_date,
        ai_summary: visit.ai_summary || undefined,
        next_visit_required: visit.next_visit_required || 'no',
        next_visit_date: visit.next_visit_date || undefined,
        next_visit_purpose: visit.next_visit_purpose || undefined,
      });
      navigate(`/visit/${visit.id}/complete`);
    } catch {
      setClockingOut(false);
    }
  };

  return (
    <BdmShell title="Completeness Check" subtitle={outletName} onBack>
      <Box sx={{ display: 'flex', justifyContent: 'center', my: 3 }}>
        <Box
          sx={{
            width: 120,
            height: 120,
            borderRadius: '50%',
            border: '8px solid',
            borderColor: donePct === 100 ? 'success.main' : 'primary.main',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography variant="h4" fontWeight={800}>
            {donePct}%
          </Typography>
        </Box>
      </Box>
      <Typography textAlign="center" color="text.secondary" sx={{ mb: 2 }}>
        {donePct === 100 ? 'All steps completed' : 'A few optional steps are still open'}
      </Typography>

      <Card variant="outlined" sx={{ borderColor: '#EEF0F6', mb: 3 }}>
        <List disablePadding>
          {items.map((c) => (
            <ListItem key={c.key} dense>
              <ListItemIcon sx={{ minWidth: 32 }}>
                {c.done ? <CheckCircleIcon color="success" fontSize="small" /> : <RadioButtonUncheckedIcon color="disabled" fontSize="small" />}
              </ListItemIcon>
              <ListItemText primary={c.label} primaryTypographyProps={{ variant: 'body2' }} />
            </ListItem>
          ))}
        </List>
      </Card>

      <Button fullWidth variant="contained" color="success" size="large" onClick={clockOut} disabled={clockingOut}>
        {clockingOut ? 'Clocking Out…' : 'Clock Out & Complete Visit'}
      </Button>
    </BdmShell>
  );
}
