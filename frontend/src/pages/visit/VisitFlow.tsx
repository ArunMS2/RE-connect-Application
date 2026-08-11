import { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  TextField,
  RadioGroup,
  FormControlLabel,
  Radio,
  Chip,
  Checkbox,
  ToggleButton,
  ToggleButtonGroup,
  CircularProgress,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  MenuItem as SelectMenuItem,
  Select,
  InputLabel,
  FormControl,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import NoteAltOutlinedIcon from '@mui/icons-material/NoteAltOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import HandshakeOutlinedIcon from '@mui/icons-material/HandshakeOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { useNavigate, useParams } from 'react-router-dom';
import BdmShell from '../../components/BdmShell';
import StepDots from '../../components/StepDots';
import VoiceNoteField from '../../components/VoiceNoteField';
import PhotoCapture from '../../components/PhotoCapture';
import { useToast } from '../../components/Toast';
import { Api, AppConfig, VisitSession, PreviousOrder } from '../../api/client';

// Matches the 7-step reference flow: steps 1-6 are the guided data-entry
// steps here; step 7 (AI Summary + Outcome + Next Visit) is its own page
// since it depends on everything captured in steps 1-6.
const STEP_LABELS = ['Review Previous Orders', 'Challenges Discussed', 'Support / Actions Agreed', 'Collections', 'Next Order', 'Additional Notes'];
const TOTAL_STEPS = STEP_LABELS.length;

const STEP_META = [
  { icon: HistoryOutlinedIcon, color: '#3B5BFC' },
  { icon: ReportProblemOutlinedIcon, color: '#F59E0B' },
  { icon: HandshakeOutlinedIcon, color: '#8B5CF6' },
  { icon: PaymentsOutlinedIcon, color: '#16A34A' },
  { icon: ShoppingCartOutlinedIcon, color: '#0EA5E9' },
  { icon: EditNoteOutlinedIcon, color: '#EC4899' },
];

function StepHeader({ step, title }: { step: number; title: string }) {
  const meta = STEP_META[step - 1];
  const Icon = meta.icon;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: -0.5 }}>
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: 2,
          bgcolor: `${meta.color}1A`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon sx={{ color: meta.color, fontSize: 19 }} />
      </Box>
      <Typography fontWeight={700}>
        {step}. {title}
      </Typography>
    </Box>
  );
}

function TagChips({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (tag: string) => void }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {options.map((tag) => {
        const active = selected.includes(tag);
        return (
          <Chip
            key={tag}
            label={tag}
            icon={active ? <CheckIcon /> : undefined}
            onClick={() => onToggle(tag)}
            color={active ? 'primary' : undefined}
            variant={active ? 'filled' : 'outlined'}
            sx={{ px: 0.5 }}
          />
        );
      })}
    </Box>
  );
}

export default function VisitFlow() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [visit, setVisit] = useState<VisitSession | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [outletName, setOutletName] = useState('');
  const [previousOrders, setPreviousOrders] = useState<PreviousOrder[]>([]);
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);

  // Step 1 — Review Previous Orders
  const [fulfilment, setFulfilment] = useState<'yes' | 'partial' | 'no' | ''>('');
  const [orderIssue, setOrderIssue] = useState('');
  const [orderDiscussionNotes, setOrderDiscussionNotes] = useState('');
  // Step 2 — Challenges
  const [challenges, setChallenges] = useState<string[]>([]);
  const [challengesNotes, setChallengesNotes] = useState('');
  // Step 3 — Support / Actions
  const [support, setSupport] = useState<string[]>([]);
  const [supportNotes, setSupportNotes] = useState('');
  // Step 4 — Collections
  const [checklist, setChecklist] = useState<{ item: string; checked: boolean; note?: string }[]>([]);
  const [openChecklistNote, setOpenChecklistNote] = useState<number | null>(null);
  const [collectionAmount, setCollectionAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [prevOutstanding, setPrevOutstanding] = useState('0');
  const [remainingOutstanding, setRemainingOutstanding] = useState('0');
  const [remainingEdited, setRemainingEdited] = useState(false);
  const [collectionNotes, setCollectionNotes] = useState('');
  const [collectionPhoto, setCollectionPhoto] = useState<string | null>(null);
  // Step 5 — Next Order
  const [orderPlaced, setOrderPlaced] = useState<'yes' | 'no' | ''>('');
  const [orderProduct, setOrderProduct] = useState('');
  const [orderProductOther, setOrderProductOther] = useState('');
  const [orderQuantity, setOrderQuantity] = useState('');
  const [orderValue, setOrderValue] = useState('');
  const [orderValueEdited, setOrderValueEdited] = useState(false);
  const [expectedDelivery, setExpectedDelivery] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderPhoto, setOrderPhoto] = useState<string | null>(null);
  // Step 6 — Additional Notes / Follow-up
  const [followUpRequired, setFollowUpRequired] = useState<'yes' | 'no' | ''>('');
  const [followUpTopic, setFollowUpTopic] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [otherNotes, setOtherNotes] = useState('');

  // Auto-calculate remaining outstanding = previous outstanding − amount
  // collected, exactly the business rule requested — but only while the
  // BDM hasn't manually overridden it (real deals sometimes need a
  // different number, e.g. partial write-offs).
  useEffect(() => {
    if (remainingEdited) return;
    const rem = (Number(prevOutstanding) || 0) - (Number(collectionAmount) || 0);
    setRemainingOutstanding(String(Math.max(0, rem)));
  }, [collectionAmount, prevOutstanding, remainingEdited]);

  // Auto-calculate order value = unit price × quantity, using the
  // reference price list, while the BDM hasn't overridden it directly.
  useEffect(() => {
    if (orderValueEdited || !config) return;
    const product = orderProduct === 'Other' ? null : orderProduct;
    const price = product ? config.productPrices[product] : 0;
    if (price && orderQuantity) {
      setOrderValue(String(price * (Number(orderQuantity) || 0)));
    }
  }, [orderProduct, orderQuantity, orderValueEdited, config]);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const [v, cfg] = await Promise.all([Api.getVisit(Number(id)), Api.config()]);
      setVisit(v);
      setConfig(cfg);
      setFulfilment((v.performance_discussed as any) || '');
      setOrderIssue(v.previous_order_issue || '');
      setOrderDiscussionNotes(v.performance_notes || '');
      setChallenges(v.challenges_json || []);
      setChallengesNotes(v.challenges_notes || '');
      setSupport(v.support_json || []);
      setSupportNotes(v.support_notes || '');
      setChecklist(v.checklist_json || []);
      setCollectionAmount(v.collection_amount ? String(v.collection_amount) : '');
      setPaymentMode(v.payment_mode || '');
      setReferenceNumber(v.reference_number || '');
      setPrevOutstanding(String(v.previous_outstanding || 0));
      setRemainingOutstanding(String(v.remaining_outstanding || 0));
      setCollectionNotes(v.collection_notes || '');
      setCollectionPhoto(v.collection_photo || null);
      setOrderPlaced((v.order_placed as any) || '');
      if (v.order_product && !cfg.productOptions.includes(v.order_product)) {
        setOrderProduct('Other');
        setOrderProductOther(v.order_product);
      } else {
        setOrderProduct(v.order_product || '');
      }
      setOrderQuantity(v.order_quantity ? String(v.order_quantity) : '');
      setOrderValue(v.order_value ? String(v.order_value) : '');
      setExpectedDelivery(v.order_expected_delivery || '');
      setOrderNotes(v.order_notes || '');
      setOrderPhoto(v.order_photo || null);
      setFollowUpRequired((v.follow_up_required as any) || '');
      setFollowUpTopic(v.follow_up_topic || '');
      setFollowUpDate(v.follow_up_date || '');
      setOtherNotes(v.other_notes || '');
      const [outlet, orders] = await Promise.all([Api.outlet(v.outlet_code), Api.previousOrders(v.id)]);
      setOutletName(outlet.name);
      setPreviousOrders(orders);
    })();
  }, [id]);

  // Warn on tab close / hard refresh mid-visit - every step already saves to
  // the server as the BDM moves through it, but a hard reload would still
  // lose whatever's typed in the field they're currently on.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  if (!visit || !config) {
    return (
      <BdmShell title="Visit" onBack>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      </BdmShell>
    );
  }

  const currentStepPayload = (): Partial<VisitSession> => {
    if (step === 1) return { performance_discussed: fulfilment as any, previous_order_issue: orderIssue, performance_notes: orderDiscussionNotes };
    if (step === 2) return { challenges_json: challenges as any, challenges_notes: challengesNotes };
    if (step === 3) return { support_json: support as any, support_notes: supportNotes };
    if (step === 4)
      return {
        checklist_json: checklist as any,
        collection_amount: Number(collectionAmount) || 0,
        payment_mode: paymentMode,
        reference_number: referenceNumber,
        previous_outstanding: Number(prevOutstanding) || 0,
        remaining_outstanding: Number(remainingOutstanding) || 0,
        collection_notes: collectionNotes,
        collection_photo: collectionPhoto,
      };
    if (step === 5)
      return {
        order_placed: orderPlaced as any,
        order_product: orderProduct === 'Other' ? orderProductOther : orderProduct,
        order_quantity: Number(orderQuantity) || 0,
        order_value: Number(orderValue) || 0,
        order_expected_delivery: expectedDelivery,
        order_notes: orderNotes,
        order_photo: orderPhoto,
      };
    return { follow_up_required: followUpRequired as any, follow_up_topic: followUpTopic, follow_up_date: followUpDate, other_notes: otherNotes };
  };

  const saveCurrentStep = async (): Promise<boolean> => {
    setSaving(true);
    try {
      await Api.patchVisit(visit.id, currentStepPayload());
      return true;
    } catch {
      return false;
    } finally {
      setSaving(false);
    }
  };

  const next = async () => {
    const ok = await saveCurrentStep();
    if (!ok) return;
    if (step === TOTAL_STEPS) {
      navigate(`/visit/${visit.id}/summary`);
      return;
    }
    setStep((s) => s + 1);
  };

  const back = () => {
    if (step === 1) navigate(-1);
    else setStep((s) => s - 1);
  };

  const saveAndExit = async () => {
    setMenuAnchor(null);
    const ok = await saveCurrentStep();
    if (!ok) return;
    toast.showSaved("Visit saved — resume anytime from Today's Beat");
    navigate('/beat');
  };

  const confirmCancel = async () => {
    await Api.cancelVisit(visit.id);
    navigate('/beat');
  };

  const isStepValid = () => {
    if (step === 5)
      return orderPlaced !== '' && (orderPlaced === 'no' || ((orderProduct && (orderProduct !== 'Other' || orderProductOther)) && orderQuantity && orderValue));
    if (step === 6) return followUpRequired !== '' && (followUpRequired === 'no' || followUpTopic);
    return true;
  };

  return (
    <BdmShell
      title={outletName || 'Visit'}
      subtitle="Visit in progress"
      onBack={back}
      headerActions={
        <>
          <IconButton size="small" onClick={(e) => setMenuAnchor(e.currentTarget)}>
            <MoreVertIcon fontSize="small" />
          </IconButton>
          <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
            <MenuItem onClick={saveAndExit}>Save &amp; Continue Later</MenuItem>
            <MenuItem
              onClick={() => {
                setMenuAnchor(null);
                setCancelConfirmOpen(true);
              }}
              sx={{ color: 'error.main' }}
            >
              Cancel Visit
            </MenuItem>
          </Menu>
        </>
      }
    >
      <Box sx={{ mb: 2 }}>
        <StepDots total={TOTAL_STEPS} current={step} labels={STEP_LABELS} />
      </Box>

      <Card variant="outlined" sx={{ borderColor: '#EEF0F6', overflow: 'hidden' }}>
        <Box sx={{ height: 4, bgcolor: STEP_META[step - 1].color }} />
        <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {step === 1 && (
            <>
              <StepHeader step={1} title="Review Previous Orders" />
              <Typography variant="body2" color="text.secondary">
                Check last orders and fulfilment status.
              </Typography>

              {previousOrders.length > 0 ? (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {previousOrders.map((o, i) => (
                    <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', bgcolor: '#F4F6FB', borderRadius: 2, p: 1.25 }}>
                      <Box>
                        <Typography variant="body2" fontWeight={600}>
                          {o.order_product} · {o.order_quantity} units
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {o.visit_date}
                        </Typography>
                      </Box>
                      <Typography variant="body2" fontWeight={700}>
                        ₹{o.order_value.toLocaleString('en-IN')}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                  No previous orders on record for this outlet yet.
                </Typography>
              )}

              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Were orders delivered on time?
              </Typography>
              <RadioGroup row value={fulfilment} onChange={(e) => setFulfilment(e.target.value as any)}>
                <FormControlLabel value="yes" control={<Radio />} label="Yes" />
                <FormControlLabel value="partial" control={<Radio />} label="Partially" />
                <FormControlLabel value="no" control={<Radio />} label="No" />
              </RadioGroup>

              <FormControl fullWidth size="small">
                <InputLabel>Any issues in last order?</InputLabel>
                <Select value={orderIssue} label="Any issues in last order?" onChange={(e) => setOrderIssue(e.target.value)}>
                  <SelectMenuItem value="">None</SelectMenuItem>
                  {config.orderIssueOptions.map((o) => (
                    <SelectMenuItem key={o} value={o}>
                      {o}
                    </SelectMenuItem>
                  ))}
                </Select>
              </FormControl>

              <VoiceNoteField
                visitId={visit.id}
                label="Order Discussion Notes"
                placeholder="Write notes about order discussion..."
                value={orderDiscussionNotes}
                onChange={setOrderDiscussionNotes}
                fieldContext="previous order discussion"
              />
            </>
          )}

          {step === 2 && (
            <>
              <StepHeader step={2} title="Challenges Discussed" />
              <Typography variant="body2" color="text.secondary">
                What are the major challenges? (Select all that apply)
              </Typography>
              <TagChips
                options={config.challengeTags}
                selected={challenges}
                onToggle={(tag) => setChallenges((c) => (c.includes(tag) ? c.filter((x) => x !== tag) : [...c, tag]))}
              />
              <VoiceNoteField
                visitId={visit.id}
                label="Notes"
                placeholder="e.g. Competitor is giving heavy discount on iPhone 16."
                value={challengesNotes}
                onChange={setChallengesNotes}
                fieldContext="challenge discussed with outlet owner"
              />
            </>
          )}

          {step === 3 && (
            <>
              <StepHeader step={3} title="Support / Actions Agreed" />
              <Typography variant="body2" color="text.secondary">
                What support will help you grow?
              </Typography>
              <TagChips
                options={config.supportTags}
                selected={support}
                onToggle={(tag) => setSupport((c) => (c.includes(tag) ? c.filter((x) => x !== tag) : [...c, tag]))}
              />
              <VoiceNoteField visitId={visit.id} label="Notes" value={supportNotes} onChange={setSupportNotes} fieldContext="support/action agreed with outlet" />
            </>
          )}

          {step === 4 && (
            <>
              <StepHeader step={4} title="Collections" />
              <Typography variant="body2" color="text.secondary">
                Record collection and payment details.
              </Typography>

              {checklist.length > 0 && (
                <Box sx={{ bgcolor: '#F4F6FB', borderRadius: 2, p: 1.5 }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    Quick Check ({checklist.filter((c) => c.checked).length}/{checklist.length})
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    {checklist.map((c, i) => (
                      <Box key={c.item}>
                        <Box sx={{ display: 'flex', alignItems: 'center', py: 0.5 }}>
                          <FormControlLabel
                            sx={{ flex: 1, mr: 0 }}
                            control={
                              <Checkbox
                                size="small"
                                checked={c.checked}
                                onChange={(e) =>
                                  setChecklist((list) => list.map((x, xi) => (xi === i ? { ...x, checked: e.target.checked } : x)))
                                }
                              />
                            }
                            label={<Typography variant="body2">{c.item}</Typography>}
                          />
                          <IconButton
                            size="small"
                            onClick={() => setOpenChecklistNote((cur) => (cur === i ? null : i))}
                            sx={{ color: c.note ? 'primary.main' : 'text.disabled' }}
                          >
                            <NoteAltOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Box>
                        {openChecklistNote === i && (
                          <TextField
                            fullWidth
                            size="small"
                            placeholder={`Note for "${c.item}" (optional)`}
                            value={c.note || ''}
                            onChange={(e) =>
                              setChecklist((list) => list.map((x, xi) => (xi === i ? { ...x, note: e.target.value } : x)))
                            }
                            sx={{ mb: 1, ml: 4 }}
                          />
                        )}
                      </Box>
                    ))}
                  </Box>
                  <Divider sx={{ mt: 1 }} />
                </Box>
              )}

              <TextField label="Amount Collected (₹)" type="number" value={collectionAmount} onChange={(e) => setCollectionAmount(e.target.value)} />
              <Typography variant="body2" color="text.secondary">
                Payment Mode
              </Typography>
              <ToggleButtonGroup exclusive value={paymentMode} onChange={(_, v) => v && setPaymentMode(v)} size="small">
                <ToggleButton value="Cash">Cash</ToggleButton>
                <ToggleButton value="UPI">UPI</ToggleButton>
                <ToggleButton value="Cheque">Cheque</ToggleButton>
                <ToggleButton value="Other">Other</ToggleButton>
              </ToggleButtonGroup>
              <TextField label="Reference / Cheque No." value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} />
              <TextField label="Previous Outstanding (₹)" type="number" value={prevOutstanding} onChange={(e) => setPrevOutstanding(e.target.value)} helperText="Auto-carried from this outlet's last visit" />
              <TextField
                label="Remaining Outstanding (₹)"
                type="number"
                value={remainingOutstanding}
                onChange={(e) => {
                  setRemainingOutstanding(e.target.value);
                  setRemainingEdited(true);
                }}
                helperText={remainingEdited ? 'Manually edited' : 'Auto-calculated: previous − collected'}
              />
              <VoiceNoteField visitId={visit.id} label="Notes" placeholder="e.g. Part payment received." minRows={2} value={collectionNotes} onChange={setCollectionNotes} fieldContext="collection/payment note" />
              <PhotoCapture label="Payment Proof (Cash/UPI screenshot)" value={collectionPhoto} onChange={setCollectionPhoto} />
            </>
          )}

          {step === 5 && (
            <>
              <StepHeader step={5} title="Next Order" />
              <Typography variant="body2" color="text.secondary">
                Capture next order details and expectations.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Order Expected?
              </Typography>
              <RadioGroup row value={orderPlaced} onChange={(e) => setOrderPlaced(e.target.value as any)}>
                <FormControlLabel value="yes" control={<Radio />} label="Yes" />
                <FormControlLabel value="no" control={<Radio />} label="No" />
              </RadioGroup>
              {orderPlaced === 'yes' && (
                <>
                  <FormControl fullWidth size="small">
                    <InputLabel>Product / Category</InputLabel>
                    <Select value={orderProduct} label="Product / Category" onChange={(e) => setOrderProduct(e.target.value)}>
                      {config.productOptions.map((p) => (
                        <SelectMenuItem key={p} value={p}>
                          {p}
                        </SelectMenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  {orderProduct === 'Other' && (
                    <TextField label="Specify product" value={orderProductOther} onChange={(e) => setOrderProductOther(e.target.value)} />
                  )}
                  <TextField label="Quantity (Units)" type="number" value={orderQuantity} onChange={(e) => setOrderQuantity(e.target.value)} />
                  <TextField
                    label="Order Value (₹)"
                    type="number"
                    value={orderValue}
                    onChange={(e) => {
                      setOrderValue(e.target.value);
                      setOrderValueEdited(true);
                    }}
                    helperText={orderValueEdited ? 'Manually edited' : 'Auto-calculated: unit price × quantity'}
                  />
                  <TextField
                    label="Expected Delivery Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    value={expectedDelivery}
                    onChange={(e) => setExpectedDelivery(e.target.value)}
                  />
                  <VoiceNoteField visitId={visit.id} label="Notes" minRows={2} value={orderNotes} onChange={setOrderNotes} fieldContext="next order note" />
                  <PhotoCapture label="Order / Bill Proof (Optional)" value={orderPhoto} onChange={setOrderPhoto} />
                </>
              )}
            </>
          )}

          {step === 6 && (
            <>
              <StepHeader step={6} title="Additional Notes" />
              <Typography variant="body2" color="text.secondary">
                Follow-up Required?
              </Typography>
              <RadioGroup row value={followUpRequired} onChange={(e) => setFollowUpRequired(e.target.value as any)}>
                <FormControlLabel value="yes" control={<Radio />} label="Yes" />
                <FormControlLabel value="no" control={<Radio />} label="No" />
              </RadioGroup>
              {followUpRequired === 'yes' && (
                <>
                  <FormControl fullWidth size="small">
                    <InputLabel>Follow-up Topic</InputLabel>
                    <Select value={followUpTopic} label="Follow-up Topic" onChange={(e) => setFollowUpTopic(e.target.value)}>
                      {config.followUpTopics.map((t) => (
                        <SelectMenuItem key={t} value={t}>
                          {t}
                        </SelectMenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField
                    label="Follow-up Date"
                    type="date"
                    InputLabelProps={{ shrink: true }}
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                  />
                </>
              )}
              <VoiceNoteField
                visitId={visit.id}
                label="Notes"
                placeholder="Any other important notes or follow ups."
                minRows={4}
                value={otherNotes}
                onChange={setOtherNotes}
                fieldContext="general visit note / follow-up"
              />
            </>
          )}
        </CardContent>
      </Card>

      <Box sx={{ display: 'flex', gap: 1.5, mt: 2 }}>
        <Button variant="outlined" fullWidth onClick={back} disabled={saving}>
          Back
        </Button>
        <Button variant="contained" fullWidth onClick={next} disabled={saving || !isStepValid()}>
          {saving ? 'Saving…' : step === TOTAL_STEPS ? 'Continue to Summary' : 'Next'}
        </Button>
      </Box>

      <Dialog open={cancelConfirmOpen} onClose={() => setCancelConfirmOpen(false)}>
        <DialogTitle>Cancel this visit?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            Everything entered so far for {outletName} will be discarded. This outlet stays in your
            planned beat so you can visit it properly later.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelConfirmOpen(false)}>Keep Visit</Button>
          <Button color="error" onClick={confirmCancel}>
            Discard Visit
          </Button>
        </DialogActions>
      </Dialog>
    </BdmShell>
  );
}
