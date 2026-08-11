import { Router } from 'express';
import { db } from '../db.js';
import { computeOutletHealth, billingSummary, outletSnapshot } from '../business.js';

const router = Router();

router.get('/', (req, res) => {
  const { health, search, bdm } = req.query;
  let outlets = db.prepare('SELECT * FROM outlets').all();

  outlets = outlets.map((o) => ({ ...o, ...computeOutletHealth(o.outlet_code) }));

  if (health && health !== 'All') outlets = outlets.filter((o) => o.health === health);
  if (bdm) outlets = outlets.filter((o) => o.assigned_bdm_code === bdm);
  if (search) {
    const s = search.toLowerCase();
    outlets = outlets.filter(
      (o) => o.name.toLowerCase().includes(s) || o.owner_name?.toLowerCase().includes(s) || o.phone?.includes(s)
    );
  }

  // attach BDM name + last billing value for the table
  const bdmByCode = Object.fromEntries(db.prepare('SELECT bdm_code, name FROM bdms').all().map((b) => [b.bdm_code, b.name]));
  outlets = outlets.map((o) => ({ ...o, bdm_name: bdmByCode[o.assigned_bdm_code] || null }));

  res.json({ count: outlets.length, outlets });
});

router.get('/:code', (req, res) => {
  const snap = outletSnapshot(req.params.code);
  if (!snap) return res.status(404).json({ error: 'not found' });
  const bdm = db.prepare('SELECT * FROM bdms WHERE bdm_code = ?').get(snap.assigned_bdm_code);
  res.json({ ...snap, bdm });
});

router.get('/:code/visits', (req, res) => {
  const legacy = db
    .prepare('SELECT * FROM visits_legacy WHERE outlet_code = ? ORDER BY visit_date DESC LIMIT 30')
    .all(req.params.code);
  const structured = db
    .prepare("SELECT * FROM visit_sessions WHERE outlet_code = ? AND status='completed' ORDER BY visit_date DESC")
    .all(req.params.code)
    .map((v) => ({
      ...v,
      challenges_json: JSON.parse(v.challenges_json || '[]'),
      support_json: JSON.parse(v.support_json || '[]'),
      checklist_json: JSON.parse(v.checklist_json || '[]'),
      outcome_json: JSON.parse(v.outcome_json || '[]'),
    }));
  res.json({ legacy, structured });
});

router.get('/:code/billing', (req, res) => {
  res.json(billingSummary(req.params.code, 12));
});

// AI #9/#14 — Outlet Relationship Summary. Deliberately its own endpoint
// (not bundled into GET /:code) so the AI call only fires when a manager
// actually opens Outlet 360, not on every outlet list/table render.
router.get('/:code/relationship-summary', async (req, res) => {
  const snap = outletSnapshot(req.params.code);
  if (!snap) return res.status(404).json({ error: 'not found' });

  const visits = db
    .prepare("SELECT * FROM visit_sessions WHERE outlet_code = ? AND status='completed' ORDER BY visit_date DESC LIMIT 5")
    .all(req.params.code);

  const challengeCounts = {};
  const actionCounts = {};
  let hasOpenFollowUp = false;
  visits.forEach((v, i) => {
    JSON.parse(v.challenges_json || '[]').forEach((c) => (challengeCounts[c] = (challengeCounts[c] || 0) + 1));
    JSON.parse(v.support_json || '[]').forEach((a) => (actionCounts[a] = (actionCounts[a] || 0) + 1));
    if (i === 0 && (v.follow_up_required === 'yes' || JSON.parse(v.outcome_json || '[]').includes('followup_required'))) hasOpenFollowUp = true;
  });
  const topChallenges = Object.entries(challengeCounts).filter(([, n]) => n > 1).map(([c]) => c);
  const topActions = visits[0] ? JSON.parse(visits[0].support_json || '[]') : [];

  const { generateRelationshipSummary } = await import('../ai.js');
  const { text, source } = await generateRelationshipSummary({
    name: snap.name,
    type: snap.type,
    trendPct: snap.trendPct,
    health: snap.health,
    visitCount: visits.length,
    topChallenges,
    topActions,
    hasOpenFollowUp,
  });
  res.json({ summary: text, source });
});

export default router;
