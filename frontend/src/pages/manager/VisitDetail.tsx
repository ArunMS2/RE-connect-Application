import { useEffect, useState } from 'react';
import { Box, Card, CardContent, Typography, Chip, Grid, CircularProgress, Divider } from '@mui/material';
import { useParams } from 'react-router-dom';
import ManagerShell from '../../components/ManagerShell';
import { Api, VisitSession, Outlet } from '../../api/client';

const OUTCOME_LABELS: Record<string, string> = {
  order_placed: 'Order Placed',
  collection_received: 'Collection Received',
  followup_required: 'Follow up Required',
  owner_not_available: 'Owner Not Available',
  no_action: 'No Action / Other',
  escalation_required: 'Escalation Required',
};

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Box sx={{ mb: 1.5 }}>
      <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {label}
      </Typography>
      <Typography variant="body2">{value ?? '—'}</Typography>
    </Box>
  );
}

export default function VisitDetail() {
  const { id } = useParams();
  const [visit, setVisit] = useState<VisitSession | null>(null);
  const [outlet, setOutlet] = useState<Outlet | null>(null);

  useEffect(() => {
    if (!id) return;
    Api.getVisit(Number(id)).then(async (v) => {
      setVisit(v);
      setOutlet(await Api.outlet(v.outlet_code));
    });
  }, [id]);

  if (!visit || !outlet) {
    return (
      <ManagerShell title="Visit Detail">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      </ManagerShell>
    );
  }

  return (
    <ManagerShell title={`Visit — ${outlet.name}`}>
      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
            <Box>
              <Typography fontWeight={700}>{outlet.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {visit.visit_date} · {visit.duration_mins} min · BDM {visit.bdm_code}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {visit.outcome_json.map((o) => (
                <Chip key={o} size="small" color="primary" label={OUTCOME_LABELS[o] || o} />
              ))}
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                Performance Discussed
              </Typography>
              <Field label="Discussed with owner" value={visit.performance_discussed === 'yes' ? 'Yes' : 'No'} />
              <Field label="Notes" value={visit.performance_notes} />
            </CardContent>
          </Card>

          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                Challenges
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1 }}>
                {visit.challenges_json.map((c) => (
                  <Chip key={c} size="small" label={c} />
                ))}
              </Box>
              <Field label="Notes" value={visit.challenges_notes} />
            </CardContent>
          </Card>

          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                Support / Actions Agreed
              </Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1 }}>
                {visit.support_json.map((c) => (
                  <Chip key={c} size="small" label={c} />
                ))}
              </Box>
              <Field label="Notes" value={visit.support_notes} />
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                Checklist
              </Typography>
              {visit.checklist_json.map((c) => (
                <Box key={c.item} sx={{ mb: 0.5 }}>
                  <Typography variant="body2">
                    {c.checked ? '✅' : '⬜️'} {c.item}
                  </Typography>
                  {c.note && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', pl: 3 }}>
                      {c.note}
                    </Typography>
                  )}
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                Collection
              </Typography>
              <Field label="Amount Collected" value={`₹${(visit.collection_amount || 0).toLocaleString('en-IN')}`} />
              <Field label="Payment Mode" value={visit.payment_mode} />
              <Field label="Previous Outstanding" value={`₹${(visit.previous_outstanding || 0).toLocaleString('en-IN')}`} />
              <Field label="Remaining Outstanding" value={`₹${(visit.remaining_outstanding || 0).toLocaleString('en-IN')}`} />
              {visit.collection_photo && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                    Payment Proof
                  </Typography>
                  <img src={visit.collection_photo} alt="Payment proof" style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8 }} />
                </Box>
              )}
            </CardContent>
          </Card>

          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                Next Order
              </Typography>
              {visit.order_placed === 'yes' ? (
                <>
                  <Field label="Product" value={visit.order_product} />
                  <Field label="Quantity" value={visit.order_quantity} />
                  <Field label="Order Value" value={`₹${(visit.order_value || 0).toLocaleString('en-IN')}`} />
                  {visit.order_photo && (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                        Order / Bill Proof
                      </Typography>
                      <img src={visit.order_photo} alt="Order proof" style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8 }} />
                    </Box>
                  )}
                </>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No order placed this visit.
                </Typography>
              )}
            </CardContent>
          </Card>

          {(visit.visit_photo || (visit.visit_location_lat && visit.visit_location_lng)) && (
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography fontWeight={700} sx={{ mb: 1 }}>
                  Clock-In Evidence
                </Typography>
                {visit.visit_location_lat && visit.visit_location_lng && (
                  <Box
                    component="iframe"
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${visit.visit_location_lng - 0.006}%2C${visit.visit_location_lat - 0.004}%2C${visit.visit_location_lng + 0.006}%2C${visit.visit_location_lat + 0.004}&layer=mapnik&marker=${visit.visit_location_lat}%2C${visit.visit_location_lng}`}
                    sx={{ width: '100%', height: 140, border: 0, borderRadius: 1, display: 'block', mb: 1 }}
                    loading="lazy"
                  />
                )}
                {visit.visit_photo && (
                  <img src={visit.visit_photo} alt="Store" style={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 8 }} />
                )}
              </CardContent>
            </Card>
          )}

          <Card sx={{ mb: 2 }}>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                Other Notes
              </Typography>
              <Typography variant="body2">{visit.other_notes || '—'}</Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography fontWeight={700} sx={{ mb: 1 }}>
                AI Summary
              </Typography>
              <Typography variant="body2">{visit.ai_summary || '—'}</Typography>
              <Divider sx={{ my: 1.5 }} />
              <Field label="Next Follow-up Date" value={visit.next_followup_date} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </ManagerShell>
  );
}
