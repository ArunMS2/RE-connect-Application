import { Router } from 'express';
import { db } from '../db.js';
import { generateVisitSummary } from '../ai.js';
import { REFERENCE_DATE } from '../business.js';
import { checklistFor } from '../config.js';

const router = Router();

const UPDATABLE_FIELDS = [
  'performance_discussed',
  'performance_notes',
  'previous_order_issue',
  'challenges_json',
  'challenges_notes',
  'support_json',
  'support_notes',
  'checklist_json',
  'collection_amount',
  'payment_mode',
  'reference_number',
  'collection_notes',
  'previous_outstanding',
  'remaining_outstanding',
  'order_placed',
  'order_product',
  'order_quantity',
  'order_value',
  'order_expected_delivery',
  'order_notes',
  'other_notes',
  'follow_up_required',
  'follow_up_topic',
  'follow_up_date',
  'follow_up_notes',
  'ai_summary',
  'outcome_json',
  'outcome_notes',
  'next_followup_date',
  'next_visit_required',
  'next_visit_date',
  'next_visit_purpose',
  'next_visit_notes',
  'order_photo',
  'collection_photo',
  'visit_photo',
  'visit_location_lat',
  'visit_location_lng',
];

// What "done" means for each guided step - used both to gate Clock Out and
// to build the completeness checklist the BDM sees before submitting.
// Optional sections (e.g. collection when nothing was collected) never
// block completion, per the brief: only what's actually applicable counts.
function completenessOf(row) {
  const challenges = JSON.parse(row.challenges_json || '[]');
  const support = JSON.parse(row.support_json || '[]');
  const outcomes = JSON.parse(row.outcome_json || '[]');
  return [
    { key: 'previous_orders', label: 'Previous orders reviewed', done: !!row.performance_discussed },
    { key: 'challenges', label: 'Challenges discussed', done: challenges.length > 0 || !!row.challenges_notes },
    { key: 'support', label: 'Support / actions agreed', done: support.length > 0 || !!row.support_notes },
    { key: 'collection', label: 'Collection recorded', done: true, applicable: (row.collection_amount || 0) > 0 },
    { key: 'order', label: 'Order recorded', done: true, applicable: row.order_placed === 'yes' },
    { key: 'notes', label: 'Notes / follow-up captured', done: !!row.other_notes || row.follow_up_required === 'no' || !!row.follow_up_topic },
    { key: 'summary', label: 'AI summary generated', done: !!row.ai_summary },
    { key: 'outcome', label: 'Visit outcome selected', done: outcomes.length > 0 },
    { key: 'next_visit', label: 'Next visit confirmed', done: true, applicable: row.next_visit_required === 'yes' },
  ];
}

function serialize(row) {
  if (!row) return row;
  return {
    ...row,
    challenges_json: JSON.parse(row.challenges_json || '[]'),
    support_json: JSON.parse(row.support_json || '[]'),
    checklist_json: JSON.parse(row.checklist_json || '[]'),
    outcome_json: JSON.parse(row.outcome_json || '[]'),
    completeness: completenessOf(row),
  };
}

// Any BDM should never have two visits open at once - surfaced so the
// frontend can resume an interrupted visit instead of silently losing it.
router.get('/active/:bdmCode', (req, res) => {
  const row = db
    .prepare("SELECT * FROM visit_sessions WHERE bdm_code = ? AND status='in_progress' ORDER BY id DESC LIMIT 1")
    .get(req.params.bdmCode);
  res.json(serialize(row) || null);
});

router.post('/clock-in', (req, res) => {
  const { bdm_code, outlet_code, purpose, visit_photo, visit_location_lat, visit_location_lng } = req.body || {};
  if (!bdm_code || !outlet_code) return res.status(400).json({ error: 'bdm_code and outlet_code required' });

  // Business rule: a BDM cannot have two active visits at once. If one is
  // already open - even at a different outlet - resume it rather than
  // silently starting a second one (which would corrupt "today's beat").
  const existing = db
    .prepare("SELECT * FROM visit_sessions WHERE bdm_code = ? AND status='in_progress'")
    .get(bdm_code);
  if (existing) return res.json(serialize(existing));

  const outlet = db.prepare('SELECT * FROM outlets WHERE outlet_code = ?').get(outlet_code);
  if (!outlet) return res.status(400).json({ error: 'Unknown outlet' });
  const checklist = checklistFor(outlet.type).map((item) => ({ item, checked: false }));

  // Auto-carry the outstanding balance forward from the outlet's last
  // completed visit, so the BDM isn't asked to remember or retype it —
  // if nothing is on record yet, it starts at 0 and is a manual entry.
  const lastVisit = db
    .prepare("SELECT remaining_outstanding FROM visit_sessions WHERE outlet_code = ? AND status='completed' ORDER BY visit_date DESC, id DESC LIMIT 1")
    .get(outlet_code);
  const previousOutstanding = lastVisit ? lastVisit.remaining_outstanding || 0 : 0;

  const info = db
    .prepare(
      `INSERT INTO visit_sessions (outlet_code, bdm_code, status, visit_date, purpose, clock_in_at, checklist_json, previous_outstanding, visit_photo, visit_location_lat, visit_location_lng)
       VALUES (?, ?, 'in_progress', ?, ?, datetime('now'), ?, ?, ?, ?, ?)`
    )
    .run(
      outlet_code,
      bdm_code,
      REFERENCE_DATE,
      purpose || 'Routine visit',
      JSON.stringify(checklist),
      previousOutstanding,
      visit_photo || null,
      visit_location_lat ?? null,
      visit_location_lng ?? null
    );

  res.json(serialize(db.prepare('SELECT * FROM visit_sessions WHERE id = ?').get(info.lastInsertRowid)));
});

// Real business data for Step 1 ("Review Previous Orders") - pulled from
// this app's own completed visits for the outlet. Never invented: if there
// are no prior orders on record, the list is simply empty.
router.get('/:id/previous-orders', (req, res) => {
  const row = db.prepare('SELECT outlet_code, id FROM visit_sessions WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'not found' });
  const orders = db
    .prepare(
      `SELECT visit_date, order_product, order_quantity, order_value, order_expected_delivery
       FROM visit_sessions
       WHERE outlet_code = ? AND status='completed' AND order_placed='yes' AND id != ?
       ORDER BY visit_date DESC LIMIT 3`
    )
    .all(row.outlet_code, row.id);
  res.json(orders);
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM visit_sessions WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'not found' });
  res.json(serialize(row));
});

// Voice note persistence (raw transcript -> AI-cleaned -> BDM-confirmed),
// kept as its own small table rather than overwriting the visit's text
// fields, so a refresh/relogin can still show what was actually said vs
// what was accepted. Never touches financial/order fields directly - the
// BDM's typed amount/product fields are the only path to a real
// collection or order record.
router.post('/:id/voice-notes', (req, res) => {
  const { field_context, raw_transcript, language } = req.body || {};
  if (!raw_transcript?.trim()) return res.status(400).json({ error: 'raw_transcript required' });
  const info = db
    .prepare('INSERT INTO voice_notes (visit_id, field_context, raw_transcript, language) VALUES (?, ?, ?, ?)')
    .run(req.params.id, field_context || null, raw_transcript, language || null);
  res.json(db.prepare('SELECT * FROM voice_notes WHERE id = ?').get(info.lastInsertRowid));
});

router.patch('/:id/voice-notes/:noteId', (req, res) => {
  const { cleaned_text, accepted, final_value } = req.body || {};
  const fields = [];
  const payload = { id: req.params.noteId };
  if (cleaned_text !== undefined) { fields.push('cleaned_text = @cleaned_text'); payload.cleaned_text = cleaned_text; }
  if (accepted !== undefined) { fields.push('accepted = @accepted'); payload.accepted = accepted ? 1 : 0; }
  if (final_value !== undefined) { fields.push('final_value = @final_value'); payload.final_value = final_value; }
  if (!fields.length) return res.status(400).json({ error: 'no valid fields' });
  db.prepare(`UPDATE voice_notes SET ${fields.join(', ')}, updated_at = datetime('now') WHERE id = @id`).run(payload);
  res.json(db.prepare('SELECT * FROM voice_notes WHERE id = ?').get(req.params.noteId));
});

router.get('/:id/voice-notes', (req, res) => {
  res.json(db.prepare('SELECT * FROM voice_notes WHERE visit_id = ? ORDER BY id').all(req.params.id));
});

router.patch('/:id', (req, res) => {
  const updates = req.body || {};
  const fields = Object.keys(updates).filter((k) => UPDATABLE_FIELDS.includes(k));
  if (!fields.length) return res.status(400).json({ error: 'no valid fields' });

  const setClause = fields.map((f) => `${f} = @${f}`).join(', ');
  const payload = { id: req.params.id };
  for (const f of fields) {
    const v = updates[f];
    payload[f] = typeof v === 'object' ? JSON.stringify(v) : v;
  }
  db.prepare(`UPDATE visit_sessions SET ${setClause}, updated_at = datetime('now') WHERE id = @id`).run(payload);
  res.json(serialize(db.prepare('SELECT * FROM visit_sessions WHERE id = ?').get(req.params.id)));
});

router.post('/:id/ai-summary', async (req, res) => {
  const row = db.prepare('SELECT * FROM visit_sessions WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'not found' });
  const outlet = db.prepare('SELECT * FROM outlets WHERE outlet_code = ?').get(row.outlet_code);

  const ctx = {
    outletName: outlet?.name,
    outletType: outlet?.type,
    town: outlet?.town,
    performanceDiscussed: row.performance_discussed,
    performanceNotes: row.performance_notes,
    challenges: JSON.parse(row.challenges_json || '[]'),
    challengesNotes: row.challenges_notes,
    support: JSON.parse(row.support_json || '[]'),
    supportNotes: row.support_notes,
    collectionAmount: row.collection_amount || 0,
    paymentMode: row.payment_mode,
    remainingOutstanding: row.remaining_outstanding || 0,
    orderPlaced: row.order_placed,
    orderProduct: row.order_product,
    orderQuantity: row.order_quantity,
    orderValue: row.order_value,
    otherNotes: row.other_notes,
    followUpRequired: row.follow_up_required,
    followUpTopic: row.follow_up_topic,
    followUpDate: row.follow_up_date,
    nextVisitRequired: row.next_visit_required,
    nextVisitDate: row.next_visit_date,
  };

  const { text, source } = await generateVisitSummary(ctx);
  db.prepare("UPDATE visit_sessions SET ai_summary = ?, updated_at = datetime('now') WHERE id = ?").run(text, req.params.id);
  res.json({ summary: text, source });
});

router.post('/:id/clock-out', (req, res) => {
  const row = db.prepare('SELECT * FROM visit_sessions WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'not found' });

  const {
    outcome_json,
    outcome_notes,
    next_followup_date,
    ai_summary,
    next_visit_required,
    next_visit_date,
    next_visit_purpose,
    next_visit_notes,
  } = req.body || {};

  if (!outcome_json || outcome_json.length === 0) {
    return res.status(400).json({ error: 'Select at least one visit outcome before clocking out' });
  }

  const clockIn = new Date(row.clock_in_at + 'Z');
  const clockOut = new Date();
  const durationMins = Math.max(1, Math.round((clockOut - clockIn) / 60000));

  db.prepare(
    `UPDATE visit_sessions SET status='completed', clock_out_at = datetime('now'), duration_mins = ?,
       outcome_json = ?, outcome_notes = ?, next_followup_date = ?, ai_summary = COALESCE(?, ai_summary),
       next_visit_required = ?, next_visit_date = ?, next_visit_purpose = ?, next_visit_notes = ?,
       updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    durationMins,
    JSON.stringify(outcome_json),
    outcome_notes || null,
    next_followup_date || null,
    ai_summary || null,
    next_visit_required || 'no',
    next_visit_date || null,
    next_visit_purpose || null,
    next_visit_notes || null,
    req.params.id
  );

  res.json(serialize(db.prepare('SELECT * FROM visit_sessions WHERE id = ?').get(req.params.id)));
});

router.post('/:id/cancel', (req, res) => {
  db.prepare("UPDATE visit_sessions SET status='cancelled', updated_at = datetime('now') WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

export default router;
