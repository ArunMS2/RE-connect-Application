import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, Button, TextField, RadioGroup, FormControlLabel, Radio, CircularProgress, Chip } from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useNavigate, useParams } from 'react-router-dom';
import BdmShell from '../../components/BdmShell';
import { Api, AppConfig, VisitSession } from '../../api/client';

export default function VisitSummaryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [visit, setVisit] = useState<VisitSession | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [outletName, setOutletName] = useState('');
  const [summary, setSummary] = useState('');
  const [editing, setEditing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [outcomes, setOutcomes] = useState<string[]>([]);
  const [outcomeNotes, setOutcomeNotes] = useState('');
  const [nextVisitRequired, setNextVisitRequired] = useState<'yes' | 'no' | ''>('');
  const [nextVisitDate, setNextVisitDate] = useState('');
  const [nextVisitPurpose, setNextVisitPurpose] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const [v, cfg] = await Promise.all([Api.getVisit(Number(id)), Api.config()]);
      setVisit(v);
      setConfig(cfg);
      const outlet = await Api.outlet(v.outlet_code);
      setOutletName(outlet.name);
      if (v.outcome_json?.length) setOutcomes(v.outcome_json);
      if (v.outcome_notes) setOutcomeNotes(v.outcome_notes);
      if (v.next_visit_required) setNextVisitRequired(v.next_visit_required as any);
      if (v.next_visit_date) setNextVisitDate(v.next_visit_date);
      if (v.next_visit_purpose) setNextVisitPurpose(v.next_visit_purpose);
      if (v.ai_summary) {
        setSummary(v.ai_summary);
      } else {
        setGenerating(true);
        const res = await Api.aiSummary(v.id);
        setSummary(res.summary);
        setGenerating(false);
      }
    })();
  }, [id]);

  if (!visit || !config) {
    return (
      <BdmShell title="Summary & Outcome" onBack>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      </BdmShell>
    );
  }

  const toggleOutcome = (key: string) => setOutcomes((o) => (o.includes(key) ? o.filter((x) => x !== key) : [...o, key]));

  const isValid = outcomes.length > 0 && nextVisitRequired !== '' && (nextVisitRequired === 'no' || nextVisitDate);

  const continueToCompleteness = async () => {
    setSaving(true);
    try {
      await Api.patchVisit(visit.id, {
        ai_summary: summary,
        outcome_json: outcomes as any,
        outcome_notes: outcomeNotes,
        next_visit_required: nextVisitRequired as any,
        next_visit_date: nextVisitDate || null,
        next_visit_purpose: nextVisitPurpose,
      });
      navigate(`/visit/${visit.id}/completeness`);
    } catch {
      setSaving(false);
    }
  };

  return (
    <BdmShell title="Summary & Outcome" subtitle={outletName} onBack>
      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
        AI Generated Summary
      </Typography>
      <Card variant="outlined" sx={{ mt: 1, mb: 2, borderColor: '#EEF0F6', bgcolor: '#F0F3FF' }}>
        <CardContent>
          {generating ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 2 }}>
              <CircularProgress size={18} />
              <Typography variant="body2" color="text.secondary">
                Summarising the visit…
              </Typography>
            </Box>
          ) : editing ? (
            <TextField fullWidth multiline minRows={5} value={summary} onChange={(e) => setSummary(e.target.value)} autoFocus />
          ) : (
            <Typography variant="body2">{summary}</Typography>
          )}
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
            <Button size="small" startIcon={<AutoAwesomeIcon fontSize="small" />} onClick={() => setEditing((e) => !e)} disabled={generating}>
              {editing ? 'Done Editing' : 'Edit Summary'}
            </Button>
          </Box>
        </CardContent>
      </Card>

      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Select Visit Outcome <Typography component="span" variant="caption" color="error.main" fontWeight={700}>· pick at least one</Typography>
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1, mb: 2 }}>
        {config.outcomeTags.map((o) => (
          <Chip
            key={o.key}
            label={o.label}
            onClick={() => toggleOutcome(o.key)}
            color={outcomes.includes(o.key) ? 'primary' : undefined}
            variant={outcomes.includes(o.key) ? 'filled' : 'outlined'}
            sx={{ px: 0.5 }}
          />
        ))}
      </Box>
      <TextField
        fullWidth
        label="Outcome Notes"
        placeholder="e.g. Order confirmed for ₹32,450."
        multiline
        minRows={2}
        value={outcomeNotes}
        onChange={(e) => setOutcomeNotes(e.target.value)}
        sx={{ mb: 3 }}
      />

      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
        Next Visit Confirmation
      </Typography>
      <Box sx={{ mt: 1, mb: nextVisitRequired === 'yes' ? 2 : 3 }}>
        <RadioGroup row value={nextVisitRequired} onChange={(e) => setNextVisitRequired(e.target.value as any)}>
          <FormControlLabel value="yes" control={<Radio />} label="Yes" />
          <FormControlLabel value="no" control={<Radio />} label="No" />
        </RadioGroup>
        {nextVisitRequired === 'yes' && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField
              label="Next Visit Date"
              type="date"
              InputLabelProps={{ shrink: true }}
              value={nextVisitDate}
              onChange={(e) => setNextVisitDate(e.target.value)}
            />
            <TextField label="Purpose / Focus" placeholder="e.g. Review delivery & new scheme" value={nextVisitPurpose} onChange={(e) => setNextVisitPurpose(e.target.value)} />
          </Box>
        )}
      </Box>

      <Button fullWidth variant="contained" size="large" onClick={continueToCompleteness} disabled={saving || generating || !isValid}>
        {saving ? 'Saving…' : 'Save & Continue'}
      </Button>
      {!isValid && !generating && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 1 }}>
          Select an outcome and confirm the next visit to continue.
        </Typography>
      )}
    </BdmShell>
  );
}
