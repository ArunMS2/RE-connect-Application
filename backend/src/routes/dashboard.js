import { Router } from 'express';
import { db } from '../db.js';
import { computeOutletHealth, REFERENCE_DATE } from '../business.js';
import { generateManagerDaySummary } from '../ai.js';

const router = Router();

router.get('/', async (req, res) => {
  const date = req.query.date || REFERENCE_DATE;

  const totalOutlets = db.prepare('SELECT COUNT(*) c FROM outlets').get().c;

  const todayVisits = db
    .prepare("SELECT * FROM visit_sessions WHERE visit_date = ? ORDER BY clock_in_at DESC")
    .all(date);
  const completedToday = todayVisits.filter((v) => v.status === 'completed').length;
  const pendingToday = todayVisits.filter((v) => v.status === 'in_progress').length;
  const withOutcomeToday = todayVisits.filter((v) => v.status === 'completed' && ((v.collection_amount || 0) > 0 || v.order_placed === 'yes')).length;

  const outlets = db.prepare('SELECT outlet_code FROM outlets').all();
  let dormant = 0;
  let declining = 0;
  for (const o of outlets) {
    const h = computeOutletHealth(o.outlet_code);
    if (h.health === 'Dormant') dormant++;
    if (h.trendPct !== null && h.trendPct <= -25) declining++;
  }

  const openFollowUps = db
    .prepare(`SELECT COUNT(*) c FROM visit_sessions WHERE status='completed' AND outcome_json LIKE '%followup_required%'
      AND id NOT IN (
        SELECT vs2.id FROM visit_sessions vs2
        JOIN visit_sessions vs3 ON vs3.outlet_code = vs2.outlet_code AND vs3.visit_date > vs2.visit_date AND vs3.status='completed'
      )`)
    .get().c;

  const collectionsToday = todayVisits.reduce((s, v) => s + (v.collection_amount || 0), 0);
  const ordersToday = todayVisits.reduce((s, v) => s + (v.order_value || 0), 0);

  const bdmByCode = Object.fromEntries(db.prepare('SELECT bdm_code, name FROM bdms').all().map((b) => [b.bdm_code, b.name]));
  const outletByCode = Object.fromEntries(db.prepare('SELECT outlet_code, name FROM outlets').all().map((o) => [o.outlet_code, o.name]));

  const recentVisits = db
    .prepare("SELECT * FROM visit_sessions WHERE status='completed' ORDER BY clock_out_at DESC LIMIT 10")
    .all()
    .map((v) => ({
      id: v.id,
      outlet: outletByCode[v.outlet_code] || v.outlet_code,
      bdm: bdmByCode[v.bdm_code] || v.bdm_code,
      duration_mins: v.duration_mins,
      outcome: JSON.parse(v.outcome_json || '[]'),
      collection_amount: v.collection_amount,
      order_value: v.order_value,
      visit_date: v.visit_date,
      next_followup_date: v.next_followup_date,
    }));

  const { text: aiSummary, source: aiSource } = await generateManagerDaySummary({
    visitsCompleted: completedToday,
    withOutcome: withOutcomeToday,
    followUpCount: openFollowUps,
    decliningCount: declining,
    dormantCount: dormant,
    totalOutlets,
  });

  res.json({
    date,
    todaysVisits: { completed: completedToday, pending: pendingToday },
    dormantOutlets: dormant,
    decliningOutlets: declining,
    openFollowUps,
    collectionsToday,
    ordersToday,
    totalOutlets,
    recentVisits,
    aiSummary,
    aiSource,
  });
});

// Manager Reports: outlet health distribution, BDM leaderboard, and the
// outlets most in need of attention — all deterministic aggregates from
// real data, no AI needed here per the cost-control principle (this is
// exactly the kind of thing rules answer better than an LLM would).
router.get('/reports', (req, res) => {
  const outlets = db.prepare('SELECT outlet_code FROM outlets').all();
  const dist = { Healthy: 0, 'Needs Attention': 0, Dormant: 0 };
  const declining = [];
  for (const o of outlets) {
    const h = computeOutletHealth(o.outlet_code);
    dist[h.health] = (dist[h.health] || 0) + 1;
    if (h.trendPct !== null && h.trendPct <= -25) {
      const outlet = db.prepare('SELECT name, town FROM outlets WHERE outlet_code = ?').get(o.outlet_code);
      declining.push({ name: outlet.name, town: outlet.town, trendPct: h.trendPct, health: h.health });
    }
  }
  declining.sort((a, b) => a.trendPct - b.trendPct);

  const bdms = db.prepare('SELECT bdm_code, name FROM bdms').all();
  const leaderboard = bdms.map((b) => {
    const visits = db.prepare("SELECT * FROM visit_sessions WHERE bdm_code = ? AND status='completed'").all(b.bdm_code);
    return {
      name: b.name,
      visits: visits.length,
      collections: visits.reduce((s, v) => s + (v.collection_amount || 0), 0),
      orders: visits.reduce((s, v) => s + (v.order_placed === 'yes' ? v.order_value || 0 : 0), 0),
    };
  }).sort((a, b) => b.visits - a.visits);

  res.json({ healthDistribution: dist, decliningOutlets: declining.slice(0, 8), bdmLeaderboard: leaderboard });
});

export default router;
