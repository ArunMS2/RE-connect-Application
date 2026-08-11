import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, Chip, CircularProgress, Divider, Button, TextField, IconButton } from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { useParams } from 'react-router-dom';
import BdmShell from '../../components/BdmShell';
import { useToast } from '../../components/Toast';
import { Api, VisitSession, Outlet } from '../../api/client';

const OUTCOME_LABELS: Record<string, string> = {
  order_placed: 'Order Placed',
  collection_received: 'Collection Received',
  followup_required: 'Follow up Required',
  owner_not_available: 'Owner Not Available',
  no_action: 'No Action / Other',
  escalation_required: 'Escalation Required',
};

function Section({ label, color, children }: { label: string; color: string; children: React.ReactNode }) {
  return (
    <Card variant="outlined" sx={{ mb: 1.5, borderColor: '#EEF0F6', overflow: 'hidden' }}>
      <Box sx={{ height: 3, bgcolor: color }} />
      <CardContent sx={{ py: 1.5 }}>
        <Typography variant="caption" fontWeight={700} sx={{ color, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {label}
        </Typography>
        <Box sx={{ mt: 0.75 }}>{children}</Box>
      </CardContent>
    </Card>
  );
}

function EvidencePhoto({ label, src }: { label: string; src: string | null }) {
  if (!src) return null;
  return (
    <Box sx={{ mt: 1 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
        {label}
      </Typography>
      <img src={src} alt={label} style={{ width: '100%', maxHeight: 160, objectFit: 'cover', borderRadius: 8, display: 'block' }} />
    </Box>
  );
}

// Read-only by default, since a submitted visit is the trustworthy record
// — but the BDM who created it can switch to Edit if something needs
// correcting (a typo'd amount, a missed note). Managers never get this
// edit control on this same record; that asymmetry is deliberate.
export default function VisitDetails() {
  const { id } = useParams();
  const toast = useToast();
  const [visit, setVisit] = useState<VisitSession | null>(null);
  const [outlet, setOutlet] = useState<Outlet | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Partial<VisitSession>>({});

  useEffect(() => {
    if (!id) return;
    Api.getVisit(Number(id)).then(async (v) => {
      setVisit(v);
      setOutlet(await Api.outlet(v.outlet_code));
    });
  }, [id]);

  if (!visit || !outlet) {
    return (
      <BdmShell title="Visit Details" onBack>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      </BdmShell>
    );
  }

  const startEdit = () => {
    setDraft({
      performance_notes: visit.performance_notes,
      challenges_notes: visit.challenges_notes,
      support_notes: visit.support_notes,
      collection_amount: visit.collection_amount,
      remaining_outstanding: visit.remaining_outstanding,
      order_product: visit.order_product,
      order_quantity: visit.order_quantity,
      order_value: visit.order_value,
      other_notes: visit.other_notes,
    });
    setEditing(true);
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      const updated = await Api.patchVisit(visit.id, draft);
      setVisit(updated);
      setEditing(false);
      toast.showSaved('Visit updated');
    } catch {
      setSaving(false);
      return;
    }
    setSaving(false);
  };

  const clockIn = visit.clock_in_at ? new Date(visit.clock_in_at + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
  const clockOut = visit.clock_out_at ? new Date(visit.clock_out_at + 'Z').toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '';
  const mapSrc =
    visit.visit_location_lat && visit.visit_location_lng
      ? `https://www.openstreetmap.org/export/embed.html?bbox=${visit.visit_location_lng - 0.006}%2C${visit.visit_location_lat - 0.004}%2C${visit.visit_location_lng + 0.006}%2C${visit.visit_location_lat + 0.004}&layer=mapnik&marker=${visit.visit_location_lat}%2C${visit.visit_location_lng}`
      : null;

  return (
    <BdmShell
      title={outlet.name}
      subtitle={visit.status === 'completed' ? 'Visit Completed' : 'Visit In Progress'}
      onBack
      headerActions={
        visit.status === 'completed' ? (
          <IconButton size="small" onClick={() => (editing ? setEditing(false) : startEdit())} sx={{ color: '#fff' }}>
            {editing ? <CloseIcon fontSize="small" /> : <EditOutlinedIcon fontSize="small" />}
          </IconButton>
        ) : undefined
      }
    >
      <Card sx={{ mb: 2, background: 'linear-gradient(135deg, #3B5BFC 0%, #6C82FF 100%)', color: '#fff' }}>
        <CardContent sx={{ py: 2 }}>
          <Typography fontWeight={800} variant="subtitle1">
            {outlet.name}
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.9 }}>
            Visit ID: {visit.id} · {visit.visit_date}
          </Typography>
          {visit.status === 'completed' && (
            <Typography variant="body2" fontWeight={700} sx={{ mt: 0.5 }}>
              {clockIn} — {clockOut} · {visit.duration_mins} min
            </Typography>
          )}
        </CardContent>
      </Card>

      {editing && (
        <Card variant="outlined" sx={{ mb: 2, borderColor: 'primary.main', bgcolor: '#F0F3FF' }}>
          <CardContent>
            <Typography variant="caption" fontWeight={700} color="primary.main" sx={{ display: 'block', mb: 1 }}>
              EDITING — correct anything that needs fixing, then Save
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              <TextField
                label="Performance / Business Review Notes"
                multiline
                minRows={2}
                size="small"
                value={draft.performance_notes || ''}
                onChange={(e) => setDraft((d) => ({ ...d, performance_notes: e.target.value }))}
              />
              <TextField
                label="Challenge Notes"
                multiline
                minRows={2}
                size="small"
                value={draft.challenges_notes || ''}
                onChange={(e) => setDraft((d) => ({ ...d, challenges_notes: e.target.value }))}
              />
              <TextField
                label="Amount Collected (₹)"
                type="number"
                size="small"
                value={draft.collection_amount ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, collection_amount: Number(e.target.value) }))}
              />
              <TextField
                label="Remaining Outstanding (₹)"
                type="number"
                size="small"
                value={draft.remaining_outstanding ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, remaining_outstanding: Number(e.target.value) }))}
              />
              <TextField
                label="Order Value (₹)"
                type="number"
                size="small"
                value={draft.order_value ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, order_value: Number(e.target.value) }))}
              />
              <TextField
                label="Other Notes"
                multiline
                minRows={2}
                size="small"
                value={draft.other_notes || ''}
                onChange={(e) => setDraft((d) => ({ ...d, other_notes: e.target.value }))}
              />
              <Button variant="contained" onClick={saveEdit} disabled={saving}>
                {saving ? 'Saving…' : 'Save Changes'}
              </Button>
            </Box>
          </CardContent>
        </Card>
      )}

      {(visit.visit_photo || mapSrc) && (
        <Section label="Clock-In Evidence" color="#3B5BFC">
          {mapSrc && (
            <Box component="iframe" src={mapSrc} sx={{ width: '100%', height: 130, border: 0, borderRadius: 1, display: 'block', mb: 1 }} loading="lazy" />
          )}
          <EvidencePhoto label="Store Photo" src={visit.visit_photo} />
        </Section>
      )}

      <Section label="Business Review" color="#3B5BFC">
        <Typography variant="body2" fontWeight={600}>
          {visit.performance_discussed === 'yes' ? 'Reviewed' : visit.performance_discussed === 'partial' ? 'Partially reviewed' : 'Not reviewed'}
        </Typography>
        {visit.performance_notes && (
          <Typography variant="body2" color="text.secondary">
            {visit.performance_notes}
          </Typography>
        )}
      </Section>

      <Section label="Challenges" color="#F59E0B">
        {visit.challenges_json.length ? (
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 0.5 }}>
            {visit.challenges_json.map((c) => (
              <Chip key={c} size="small" label={c} />
            ))}
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary">
            None recorded.
          </Typography>
        )}
        {visit.challenges_notes && (
          <Typography variant="body2" color="text.secondary">
            {visit.challenges_notes}
          </Typography>
        )}
      </Section>

      <Section label="Actions / Support Agreed" color="#8B5CF6">
        {visit.support_json.length ? (
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 0.5 }}>
            {visit.support_json.map((s) => (
              <Chip key={s} size="small" label={s} />
            ))}
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary">
            None recorded.
          </Typography>
        )}
        {visit.support_notes && (
          <Typography variant="body2" color="text.secondary">
            {visit.support_notes}
          </Typography>
        )}
      </Section>

      <Section label="Checklist" color="#0EA5E9">
        {visit.checklist_json.map((c) => (
          <Box key={c.item} sx={{ mb: 0.5 }}>
            <Typography variant="body2">
              {c.checked ? '✓' : '○'} {c.item}
            </Typography>
            {c.note && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', pl: 2.5 }}>
                {c.note}
              </Typography>
            )}
          </Box>
        ))}
      </Section>

      {visit.collection_amount > 0 && (
        <Section label="Collection" color="#16A34A">
          <Typography variant="body2" fontWeight={700}>
            ₹{visit.collection_amount.toLocaleString('en-IN')} via {visit.payment_mode || 'Cash'}
          </Typography>
          {visit.reference_number && (
            <Typography variant="caption" color="text.secondary">
              Ref: {visit.reference_number}
            </Typography>
          )}
          {visit.remaining_outstanding > 0 && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              ₹{visit.remaining_outstanding.toLocaleString('en-IN')} still outstanding
            </Typography>
          )}
          <EvidencePhoto label="Payment Proof" src={visit.collection_photo} />
        </Section>
      )}

      {visit.order_placed === 'yes' && (
        <Section label="Order" color="#0EA5E9">
          <Typography variant="body2" fontWeight={700}>
            {visit.order_quantity} × {visit.order_product}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            ₹{(visit.order_value || 0).toLocaleString('en-IN')}
            {visit.order_expected_delivery ? ` · Delivery by ${visit.order_expected_delivery}` : ''}
          </Typography>
          <EvidencePhoto label="Order / Bill Proof" src={visit.order_photo} />
        </Section>
      )}

      {visit.follow_up_required === 'yes' && (
        <Section label="Follow-up" color="#EC4899">
          <Typography variant="body2" fontWeight={700}>
            {visit.follow_up_topic} {visit.follow_up_date ? `· ${visit.follow_up_date}` : ''}
          </Typography>
        </Section>
      )}

      {visit.outcome_json.length > 0 && (
        <Section label="Visit Outcome" color="#3B5BFC">
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
            {visit.outcome_json.map((o) => (
              <Chip key={o} size="small" color="primary" label={OUTCOME_LABELS[o] || o} />
            ))}
          </Box>
        </Section>
      )}

      {visit.next_visit_required === 'yes' && (
        <Section label="Next Visit" color="#3B5BFC">
          <Typography variant="body2" fontWeight={700}>
            {visit.next_visit_date} {visit.next_visit_purpose ? `· ${visit.next_visit_purpose}` : ''}
          </Typography>
        </Section>
      )}

      {visit.ai_summary && (
        <Card sx={{ mb: 2, bgcolor: '#F0F3FF', border: '1px solid #E0E7FF' }} elevation={0}>
          <CardContent sx={{ py: 1.5 }}>
            <Typography variant="caption" fontWeight={700} color="primary.main" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
              AI Visit Summary
            </Typography>
            <Divider sx={{ my: 1 }} />
            <Typography variant="body2">{visit.ai_summary}</Typography>
          </CardContent>
        </Card>
      )}
    </BdmShell>
  );
}
