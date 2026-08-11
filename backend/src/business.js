import { db } from './db.js';

// The seed data (billing + visits) spans Feb-2026 to Jul-2026. We treat the
// day after the data ends as "today" for the app so health/gap logic is
// meaningful. In a real deployment this would just be `new Date()`.
export const REFERENCE_DATE = '2026-08-01';

function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}

// Outlet Health (auto), matches the legend on the design:
//  - Healthy: billing stable/recent and a visit within the last 30 days
//  - Needs Attention: billing dropped materially, or no visit in 21-45 days
//  - Dormant: no billing for 60+ days (or ever)
export function computeOutletHealth(outletCode) {
  const billingRows = db
    .prepare('SELECT month, value FROM billing_monthly WHERE outlet_code = ? ORDER BY month')
    .all(outletCode);

  const lastVisit = db
    .prepare(
      `SELECT MAX(visit_date) d FROM (
         SELECT visit_date FROM visits_legacy WHERE outlet_code = ?
         UNION ALL
         SELECT visit_date FROM visit_sessions WHERE outlet_code = ? AND status='completed'
       )`
    )
    .get(outletCode, outletCode);

  if (billingRows.length === 0) {
    return { health: 'Dormant', lastBillingMonth: null, trendPct: null, lastVisitDate: lastVisit.d || null };
  }

  const last = billingRows[billingRows.length - 1];
  const prev = billingRows.length > 1 ? billingRows[billingRows.length - 2] : null;
  const trendPct = prev && prev.value > 0 ? Math.round(((last.value - prev.value) / prev.value) * 100) : null;

  const lastBillingGapDays = daysBetween(`${last.month}-01`, REFERENCE_DATE);
  const visitGapDays = lastVisit.d ? daysBetween(lastVisit.d, REFERENCE_DATE) : 9999;

  let health = 'Healthy';
  if (lastBillingGapDays > 60) health = 'Dormant';
  else if (lastBillingGapDays > 35 || (trendPct !== null && trendPct <= -25) || visitGapDays > 45) health = 'Needs Attention';

  return { health, lastBillingMonth: last.month, trendPct, lastVisitDate: lastVisit.d || null };
}

export function billingSummary(outletCode, months = 6) {
  return db
    .prepare('SELECT month, units, value FROM billing_monthly WHERE outlet_code = ? ORDER BY month DESC LIMIT ?')
    .all(outletCode, months)
    .reverse();
}

export function outletSnapshot(outletCode) {
  const outlet = db.prepare('SELECT * FROM outlets WHERE outlet_code = ?').get(outletCode);
  if (!outlet) return null;
  const health = computeOutletHealth(outletCode);
  const billing = billingSummary(outletCode);
  return { ...outlet, ...health, billing };
}
