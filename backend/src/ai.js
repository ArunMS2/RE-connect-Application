// AI is used ONLY to summarise a visit that already happened, from the
// structured fields the BDM entered. It never invents figures — every
// number in the prompt comes from the database, and the fallback template
// only ever echoes back fields that were actually filled in.

const MODEL = 'claude-sonnet-4-6';

function buildPrompt(ctx) {
  return `You are writing a short internal visit summary for a sales manager. Use only the facts given below, in plain business English, 3-5 sentences, no headers or bullet points, no invented numbers.

Outlet: ${ctx.outletName} (${ctx.outletType}, ${ctx.town})
Performance discussed with owner: ${ctx.performanceDiscussed}
Performance notes: ${ctx.performanceNotes || 'none'}
Challenges raised: ${ctx.challenges.join(', ') || 'none'}
Challenge notes: ${ctx.challengesNotes || 'none'}
Support/actions agreed: ${ctx.support.join(', ') || 'none'}
Support notes: ${ctx.supportNotes || 'none'}
Collection: amount collected Rs.${ctx.collectionAmount}, payment mode ${ctx.paymentMode || 'n/a'}, remaining outstanding Rs.${ctx.remainingOutstanding}
Next order: ${ctx.orderPlaced === 'yes' ? `${ctx.orderQuantity} units of ${ctx.orderProduct}, value Rs.${ctx.orderValue}` : 'no order placed'}
Follow-up: ${ctx.followUpRequired === 'yes' ? `${ctx.followUpTopic || 'general'} by ${ctx.followUpDate || 'unspecified date'}` : 'none required'}
Next visit: ${ctx.nextVisitRequired === 'yes' ? `confirmed for ${ctx.nextVisitDate || 'unspecified date'}` : 'not yet confirmed'}
Other notes: ${ctx.otherNotes || 'none'}`;
}

function templateFallback(ctx) {
  const parts = [];
  parts.push(
    `Visited ${ctx.outletName}${ctx.performanceDiscussed === 'yes' ? ', reviewed previous orders and performance with the owner' : ''}.`
  );
  if (ctx.challenges.length) parts.push(`Main issue raised: ${ctx.challenges.join(', ').toLowerCase()}.`);
  if (ctx.support.length) parts.push(`Agreed to help with ${ctx.support.join(', ').toLowerCase()}.`);
  if (ctx.collectionAmount > 0) {
    parts.push(
      `Collected Rs.${ctx.collectionAmount.toLocaleString('en-IN')}${
        ctx.remainingOutstanding > 0 ? ` towards outstanding, Rs.${ctx.remainingOutstanding.toLocaleString('en-IN')} remaining.` : '.'
      }`
    );
  }
  if (ctx.orderPlaced === 'yes') {
    parts.push(`Placed an order for ${ctx.orderProduct} (${ctx.orderQuantity} units, Rs.${Number(ctx.orderValue).toLocaleString('en-IN')}).`);
  }
  if (ctx.followUpRequired === 'yes') {
    parts.push(`Follow-up needed on ${ctx.followUpTopic || 'this'} by ${ctx.followUpDate || 'a date to be confirmed'}.`);
  }
  if (ctx.nextVisitRequired === 'yes' && ctx.nextVisitDate) {
    parts.push(`Next visit confirmed for ${ctx.nextVisitDate}.`);
  }
  if (ctx.otherNotes) parts.push(ctx.otherNotes);
  return parts.join(' ');
}

export async function generateVisitSummary(ctx) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return { text: templateFallback(ctx), source: 'template-fallback (no ANTHROPIC_API_KEY set)' };
  }
  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 300,
        messages: [{ role: 'user', content: buildPrompt(ctx) }],
      }),
    });
    if (!resp.ok) throw new Error(`Anthropic API ${resp.status}`);
    const data = await resp.json();
    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
    return { text: text || templateFallback(ctx), source: 'anthropic-api' };
  } catch (err) {
    console.error('AI summary generation failed, using fallback:', err.message);
    return { text: templateFallback(ctx), source: 'template-fallback (api error)' };
  }
}

// Very short line used on Today's Beat / dashboard, no LLM call needed -
// derived purely from data so it always works offline.
export function morningBriefLine(outlet, health) {
  if (health.health === 'Dormant') return `No billing since ${health.lastBillingMonth || 'records began'} — worth finding out why.`;
  if (health.health === 'Needs Attention' && health.trendPct !== null && health.trendPct < 0)
    return `Billing down ${Math.abs(health.trendPct)}% vs previous month.`;
  if (health.lastVisitDate) return `Last visited ${health.lastVisitDate}.`;
  return 'No visit on record yet.';
}

// Today's Work Summary (§24 of the brief): a recap of the BDM's own day,
// grounded entirely in visits they actually completed today — never a
// prediction, never a target, just what's in the database.
function dayPrompt(stats) {
  return `Write a short, encouraging 2-3 sentence recap of a field sales rep's day for their own app, in plain English, no headers, no bullet points, no invented numbers. Use only these facts:

Outlets visited today: ${stats.visitCount}
Orders placed: ${stats.orderCount} (total value Rs.${stats.orderValue})
Collections: ${stats.collectionCount} (total Rs.${stats.collectionValue})
Follow-ups still open: ${stats.openFollowUps}
Outlets still pending on today's beat: ${stats.pendingCount}`;
}

function dayTemplateFallback(stats) {
  if (stats.visitCount === 0) return 'No visits completed yet today — your planned outlets are still on the beat.';
  const parts = [`Visited ${stats.visitCount} outlet${stats.visitCount === 1 ? '' : 's'} today.`];
  if (stats.orderCount > 0) parts.push(`Placed ${stats.orderCount} order${stats.orderCount === 1 ? '' : 's'} worth Rs.${stats.orderValue.toLocaleString('en-IN')}.`);
  if (stats.collectionCount > 0) parts.push(`Collected Rs.${stats.collectionValue.toLocaleString('en-IN')} across ${stats.collectionCount} outlet${stats.collectionCount === 1 ? '' : 's'}.`);
  if (stats.openFollowUps > 0) parts.push(`${stats.openFollowUps} follow-up${stats.openFollowUps === 1 ? ' is' : 's are'} still open.`);
  if (stats.pendingCount > 0) parts.push(`${stats.pendingCount} outlet${stats.pendingCount === 1 ? '' : 's'} still pending on today's beat.`);
  return parts.join(' ');
}

export async function generateDaySummary(stats) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || stats.visitCount === 0) {
    return { text: dayTemplateFallback(stats), source: apiKey ? 'template-fallback (no visits yet)' : 'template-fallback (no ANTHROPIC_API_KEY set)' };
  }
  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 200, messages: [{ role: 'user', content: dayPrompt(stats) }] }),
    });
    if (!resp.ok) throw new Error(`Anthropic API ${resp.status}`);
    const data = await resp.json();
    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
    return { text: text || dayTemplateFallback(stats), source: 'anthropic-api' };
  } catch (err) {
    console.error('Day summary generation failed, using fallback:', err.message);
    return { text: dayTemplateFallback(stats), source: 'template-fallback (api error)' };
  }
}

// AI #12 — Manager Daily Summary: rolls up today's activity across all
// BDMs so the manager doesn't have to read every individual visit.
function managerDayPrompt(stats) {
  return `Write a 2-3 sentence business recap for a sales manager's dashboard, plain English, no headers, no bullets, no invented numbers. Use only these facts:

Visits completed today: ${stats.visitsCompleted}
Visits with an order or collection: ${stats.withOutcome}
Outlets needing follow-up: ${stats.followUpCount}
Outlets with significant billing decline (>=25%): ${stats.decliningCount}
Dormant outlets overall: ${stats.dormantCount} of ${stats.totalOutlets}`;
}
function managerDayFallback(stats) {
  if (stats.visitsCompleted === 0) return 'No visits completed yet today.';
  const parts = [`${stats.visitsCompleted} visit${stats.visitsCompleted === 1 ? '' : 's'} completed today, ${stats.withOutcome} with an order or collection.`];
  if (stats.followUpCount > 0) parts.push(`${stats.followUpCount} outlet${stats.followUpCount === 1 ? '' : 's'} need follow-up.`);
  if (stats.decliningCount > 0) parts.push(`${stats.decliningCount} outlet${stats.decliningCount === 1 ? '' : 's'} showed significant billing decline.`);
  parts.push(`${stats.dormantCount} of ${stats.totalOutlets} outlets remain dormant.`);
  return parts.join(' ');
}
export async function generateManagerDaySummary(stats) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return { text: managerDayFallback(stats), source: 'template-fallback (no ANTHROPIC_API_KEY set)' };
  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 200, messages: [{ role: 'user', content: managerDayPrompt(stats) }] }),
    });
    if (!resp.ok) throw new Error(`Anthropic API ${resp.status}`);
    const data = await resp.json();
    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
    return { text: text || managerDayFallback(stats), source: 'anthropic-api' };
  } catch (err) {
    return { text: managerDayFallback(stats), source: 'template-fallback (api error)' };
  }
}

// AI #9/#14 — Outlet Relationship Summary: condenses an outlet's full
// history (billing trend, visits, challenges, actions) for Outlet 360, so
// the manager doesn't have to read the whole timeline.
function relationshipPrompt(ctx) {
  return `Write a 2-3 sentence relationship summary for a retail outlet, for a sales manager reviewing outlet history, plain English, no headers, no bullets, no invented facts. Use only:

Outlet: ${ctx.name} (${ctx.type})
Billing trend: ${ctx.trendPct !== null ? `${ctx.trendPct}% vs previous month` : 'not enough billing history'}
Health status: ${ctx.health}
Total visits on record: ${ctx.visitCount}
Recurring challenges raised: ${ctx.topChallenges.join(', ') || 'none recorded'}
Recent actions agreed: ${ctx.topActions.join(', ') || 'none recorded'}
Open follow-up: ${ctx.hasOpenFollowUp ? 'yes' : 'none'}`;
}
function relationshipFallback(ctx) {
  if (ctx.visitCount === 0) return 'No visits on record yet for this outlet.';
  const parts = [];
  if (ctx.trendPct !== null) parts.push(`Billing is ${ctx.trendPct < 0 ? 'down' : 'up'} ${Math.abs(ctx.trendPct)}% vs the previous month.`);
  if (ctx.topChallenges.length) parts.push(`${ctx.topChallenges.join(' and ')} has come up repeatedly.`);
  if (ctx.topActions.length) parts.push(`Recent actions agreed: ${ctx.topActions.join(', ')}.`);
  if (ctx.hasOpenFollowUp) parts.push('There is an open follow-up from the last visit.');
  if (!parts.length) parts.push(`${ctx.visitCount} visit${ctx.visitCount === 1 ? '' : 's'} on record, currently ${ctx.health.toLowerCase()}.`);
  return parts.join(' ');
}
export async function generateRelationshipSummary(ctx) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || ctx.visitCount === 0) return { text: relationshipFallback(ctx), source: apiKey ? 'template-fallback (no visits)' : 'template-fallback (no ANTHROPIC_API_KEY set)' };
  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 200, messages: [{ role: 'user', content: relationshipPrompt(ctx) }] }),
    });
    if (!resp.ok) throw new Error(`Anthropic API ${resp.status}`);
    const data = await resp.json();
    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
    return { text: text || relationshipFallback(ctx), source: 'anthropic-api' };
  } catch (err) {
    return { text: relationshipFallback(ctx), source: 'template-fallback (api error)' };
  }
}

// AI #2 — Note Cleanup / Assistant. Takes a rough typed-or-dictated note
// (possibly Tanglish/Tamil-English mixed speech transcribed by the
// browser) and tidies it into plain business English. This NEVER replaces
// the BDM's text automatically — the caller always shows both versions and
// only swaps in the cleaned text on explicit Accept.
function cleanNotePrompt(rawText, fieldContext) {
  return `Rewrite this rough field note (possibly dictated, possibly mixed Tamil/English) into one tidy business-English sentence for a sales visit record. Keep every fact — do not add or remove any information, numbers, or claims. If it's already clear, make only minimal changes. Return only the rewritten sentence, nothing else.

Context: ${fieldContext || 'visit note'}
Raw note: "${rawText}"`;
}
function cleanNoteFallback(rawText) {
  // No AI available: at minimum, trim and capitalize so the BDM isn't
  // stuck with a half-typed dictation fragment. Never fabricates content.
  const t = rawText.trim();
  if (!t) return t;
  return t.charAt(0).toUpperCase() + t.slice(1);
}
export async function cleanNote(rawText, fieldContext) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || !rawText?.trim()) {
    return { text: cleanNoteFallback(rawText || ''), source: apiKey ? 'template-fallback (empty note)' : 'template-fallback (no ANTHROPIC_API_KEY set)' };
  }
  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 150, messages: [{ role: 'user', content: cleanNotePrompt(rawText, fieldContext) }] }),
    });
    if (!resp.ok) throw new Error(`Anthropic API ${resp.status}`);
    const data = await resp.json();
    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim().replace(/^"|"$/g, '');
    return { text: text || cleanNoteFallback(rawText), source: 'anthropic-api' };
  } catch (err) {
    return { text: cleanNoteFallback(rawText), source: 'template-fallback (api error)' };
  }
}
