import { Router } from 'express';
import { db } from '../db.js';
import { computeOutletHealth, REFERENCE_DATE, billingSummary } from '../business.js';
import { checklistFor } from '../config.js';
import { generateDaySummary } from '../ai.js';

const router = Router();

router.get('/', (req, res) => {
  res.json(db.prepare('SELECT * FROM bdms').all());
});

function priorityFor(health) {
  let score = 0;
  if (health.health === 'Dormant') score += 3;
  else if (health.health === 'Needs Attention') score += 2;
  if (health.trendPct !== null && health.trendPct <= -20) score += 1;
  const label = score >= 3 ? 'High Priority' : score >= 1 ? 'Medium Priority' : 'Low Priority';
  return { score, label };
}

const DAILY_BEAT_SIZE = 10;

// Today's Beat: a FIXED set of up to 10 outlets for this BDM+date, chosen
// once by priority (dormant/needs-attention/longest-gap first) and locked
// into daily_beats. Every later call reads that same locked set, so
// "Total" never changes during the day — visits just move between
// Planned and Completed within that fixed group of (up to) 10, exactly
// matching what one BDM can realistically get through in a day.
router.get('/:code/beat', (req, res) => {
  const date = req.query.date || REFERENCE_DATE;
  const bdmCode = req.params.code;

  const existing = db.prepare('SELECT outlet_code FROM daily_beats WHERE bdm_code = ? AND beat_date = ?').all(bdmCode, date);

  let beatOutletCodes;
  if (existing.length > 0) {
    beatOutletCodes = existing.map((r) => r.outlet_code);
  } else {
    const outlets = db.prepare("SELECT * FROM outlets WHERE assigned_bdm_code = ? AND status != 'Inactive'").all(bdmCode);
    const ranked = outlets
      .map((o) => {
        const health = computeOutletHealth(o.outlet_code);
        const { score, label } = priorityFor(health);
        return { outlet_code: o.outlet_code, priority: label, priorityScore: score, lastVisitDate: health.lastVisitDate };
      })
      .sort((a, b) => {
        if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore;
        return (b.lastVisitDate || '') < (a.lastVisitDate || '') ? -1 : 1;
      })
      .slice(0, DAILY_BEAT_SIZE);

    const insert = db.prepare(
      'INSERT OR IGNORE INTO daily_beats (bdm_code, beat_date, outlet_code, priority_label, priority_score) VALUES (?, ?, ?, ?, ?)'
    );
    for (const r of ranked) insert.run(bdmCode, date, r.outlet_code, r.priority, r.priorityScore);
    beatOutletCodes = ranked.map((r) => r.outlet_code);
  }

  const completedRows = db
    .prepare("SELECT id, outlet_code FROM visit_sessions WHERE bdm_code = ? AND visit_date = ? AND status='completed'")
    .all(bdmCode, date);
  const completedToday = new Map(completedRows.map((r) => [r.outlet_code, r.id]));

  const enriched = beatOutletCodes.map((code) => {
    const outlet = db.prepare('SELECT * FROM outlets WHERE outlet_code = ?').get(code);
    const health = computeOutletHealth(code);
    const { score, label } = priorityFor(health);
    return { ...outlet, ...health, priority: label, priorityScore: score };
  });

  const completed = enriched
    .filter((o) => completedToday.has(o.outlet_code))
    .map((o) => ({ ...o, visitId: completedToday.get(o.outlet_code) }));
  const planned = enriched
    .filter((o) => !completedToday.has(o.outlet_code))
    .sort((a, b) => b.priorityScore - a.priorityScore);

  res.json({ date, planned, plannedTotal: planned.length, completed, dailyBeatSize: enriched.length });
});

// Pre-Visit Brief for a specific outlet, from this BDM's perspective.
router.get('/:code/brief/:outletCode', (req, res) => {
  const outlet = db.prepare('SELECT * FROM outlets WHERE outlet_code = ?').get(req.params.outletCode);
  if (!outlet) return res.status(404).json({ error: 'not found' });

  const health = computeOutletHealth(outlet.outlet_code);
  const billing = billingSummary(outlet.outlet_code, 2);
  const trendPct = health.trendPct;

  const lastLegacy = db
    .prepare('SELECT * FROM visits_legacy WHERE outlet_code = ? ORDER BY visit_date DESC LIMIT 1')
    .get(outlet.outlet_code);
  const lastStructured = db
    .prepare("SELECT * FROM visit_sessions WHERE outlet_code = ? AND status='completed' ORDER BY visit_date DESC LIMIT 1")
    .get(outlet.outlet_code);

  let lastDiscussion = null;
  let openFollowUps = [];
  let previousOrder = null;
  if (lastStructured) {
    lastDiscussion = lastStructured.challenges_notes || lastStructured.other_notes || null;
    const outcomes = JSON.parse(lastStructured.outcome_json || '[]');
    if (outcomes.includes('followup_required') || lastStructured.follow_up_required === 'yes') {
      openFollowUps.push(lastStructured.follow_up_topic || lastStructured.other_notes || 'Follow up pending from last visit');
    }
    const support = JSON.parse(lastStructured.support_json || '[]');
    if (support.length) openFollowUps.push(...support.map((s) => `${s} (agreed last visit)`));
    if (lastStructured.order_placed === 'yes') {
      previousOrder = {
        date: lastStructured.visit_date,
        product: lastStructured.order_product,
        quantity: lastStructured.order_quantity,
        value: lastStructured.order_value,
        expectedDelivery: lastStructured.order_expected_delivery,
      };
    }
  } else if (lastLegacy?.remarks) {
    lastDiscussion = lastLegacy.remarks;
  }

  const suggestedFocus = [];
  if (trendPct !== null && trendPct < 0) suggestedFocus.push('Discuss sales decline');
  if (health.health !== 'Healthy') suggestedFocus.push('Check competitor activity');
  suggestedFocus.push('Collect dues');
  suggestedFocus.push('Take next order');

  res.json({
    outlet,
    health,
    billing,
    trendPct,
    lastVisit: lastStructured
      ? { date: lastStructured.visit_date, purpose: lastStructured.purpose }
      : lastLegacy
      ? { date: lastLegacy.visit_date, purpose: lastLegacy.purpose }
      : null,
    lastDiscussion,
    openFollowUps,
    previousOrder,
    suggestedFocus: suggestedFocus.slice(0, 4),
    checklist: checklistFor(outlet.type),
  });
});

// BDM's own visit history — used by the "My Visits" list (§25).
router.get('/:code/visits', (req, res) => {
  const { status } = req.query;
  let sql = "SELECT * FROM visit_sessions WHERE bdm_code = ? AND status != 'cancelled'";
  const params = [req.params.code];
  if (status && status !== 'All') {
    sql += ' AND status = ?';
    params.push(status === 'Completed' ? 'completed' : 'in_progress');
  }
  sql += ' ORDER BY id DESC LIMIT 100';
  const rows = db.prepare(sql).all(...params);
  const outletByCode = Object.fromEntries(db.prepare('SELECT outlet_code, name FROM outlets').all().map((o) => [o.outlet_code, o.name]));
  res.json(
    rows.map((v) => ({
      id: v.id,
      outlet_code: v.outlet_code,
      outlet_name: outletByCode[v.outlet_code] || v.outlet_code,
      status: v.status,
      visit_date: v.visit_date,
      duration_mins: v.duration_mins,
      outcome_json: JSON.parse(v.outcome_json || '[]'),
      collection_amount: v.collection_amount,
      order_value: v.order_value,
    }))
  );
});

// BDM's own submitted orders (§26) — pulled straight from completed visits,
// no separate order table needed since one visit places at most one order.
router.get('/:code/orders', (req, res) => {
  const rows = db
    .prepare(
      `SELECT id, outlet_code, visit_date, order_product, order_quantity, order_value, order_expected_delivery
       FROM visit_sessions WHERE bdm_code = ? AND status='completed' AND order_placed='yes' ORDER BY visit_date DESC LIMIT 100`
    )
    .all(req.params.code);
  const outletByCode = Object.fromEntries(db.prepare('SELECT outlet_code, name FROM outlets').all().map((o) => [o.outlet_code, o.name]));
  res.json(rows.map((r) => ({ ...r, outlet_name: outletByCode[r.outlet_code] || r.outlet_code })));
});

// BDM's own collections (§27), same reasoning as orders above.
router.get('/:code/collections', (req, res) => {
  const rows = db
    .prepare(
      `SELECT id, outlet_code, visit_date, collection_amount, payment_mode, reference_number, remaining_outstanding
       FROM visit_sessions WHERE bdm_code = ? AND status='completed' AND collection_amount > 0 ORDER BY visit_date DESC LIMIT 100`
    )
    .all(req.params.code);
  const outletByCode = Object.fromEntries(db.prepare('SELECT outlet_code, name FROM outlets').all().map((o) => [o.outlet_code, o.name]));
  res.json(rows.map((r) => ({ ...r, outlet_name: outletByCode[r.outlet_code] || r.outlet_code })));
});

// Today's Work Summary (§24) — AI recap of the BDM's own day, grounded in
// only what's actually in the database for today.
router.get('/:code/day-summary', async (req, res) => {
  const date = req.query.date || REFERENCE_DATE;
  const todayVisits = db
    .prepare("SELECT * FROM visit_sessions WHERE bdm_code = ? AND visit_date = ? AND status='completed'")
    .all(req.params.code, date);

  const orderCount = todayVisits.filter((v) => v.order_placed === 'yes').length;
  const orderValue = todayVisits.reduce((s, v) => s + (v.order_placed === 'yes' ? v.order_value || 0 : 0), 0);
  const collectionRows = todayVisits.filter((v) => (v.collection_amount || 0) > 0);
  const collectionValue = collectionRows.reduce((s, v) => s + (v.collection_amount || 0), 0);
  const openFollowUps = todayVisits.filter((v) => v.follow_up_required === 'yes').length;

  const beatOutlets = db.prepare('SELECT outlet_code FROM daily_beats WHERE bdm_code = ? AND beat_date = ?').all(req.params.code, date);
  const completedCodes = new Set(todayVisits.map((v) => v.outlet_code));
  const pendingCount = Math.max(0, beatOutlets.length - completedCodes.size);

  const stats = {
    visitCount: todayVisits.length,
    orderCount,
    orderValue,
    collectionCount: collectionRows.length,
    collectionValue,
    openFollowUps,
    pendingCount,
  };

  const { text, source } = await generateDaySummary(stats);
  res.json({ ...stats, summary: text, source, date });
});

export default router;
