import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DB_PATH = path.join(__dirname, '..', 'data', 'app.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');

// node:sqlite has no db.transaction() wrapper (unlike better-sqlite3), so
// bulk seed inserts wrap themselves in an explicit BEGIN/COMMIT for speed
// and atomicity — without this, importing ~9,000 CSV rows one statement at
// a time is dramatically slower and any mid-import crash leaves a half
// -seeded database.
export function withTransaction(fn) {
  db.exec('BEGIN');
  try {
    fn();
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function initSchema() {
  db.exec(`
  CREATE TABLE IF NOT EXISTS bdms (
    bdm_code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    territory TEXT,
    phone TEXT,
    joined_date TEXT
  );

  CREATE TABLE IF NOT EXISTS outlets (
    outlet_code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT,
    town TEXT,
    owner_name TEXT,
    phone TEXT,
    onboarded_date TEXT,
    credit_days INTEGER,
    is_cod INTEGER DEFAULT 0,
    latitude REAL,
    longitude REAL,
    status TEXT,
    assigned_bdm_code TEXT
  );

  CREATE TABLE IF NOT EXISTS billing_monthly (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    outlet_code TEXT NOT NULL,
    month TEXT NOT NULL,
    units INTEGER,
    value REAL,
    UNIQUE(outlet_code, month)
  );

  -- Historical visit log as submitted before this app existed (read-only reference)
  CREATE TABLE IF NOT EXISTS visits_legacy (
    visit_id TEXT PRIMARY KEY,
    bdm_code TEXT,
    bdm_name TEXT,
    outlet_code TEXT,
    outlet_name TEXT,
    visit_date TEXT,
    check_in TEXT,
    duration_mins INTEGER,
    purpose TEXT,
    remarks TEXT
  );

  -- Full structured visits captured by this app going forward
  CREATE TABLE IF NOT EXISTS visit_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    outlet_code TEXT NOT NULL,
    bdm_code TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'in_progress', -- in_progress | completed | cancelled
    visit_date TEXT NOT NULL,
    purpose TEXT,
    clock_in_at TEXT,
    clock_out_at TEXT,
    duration_mins INTEGER,

    performance_discussed TEXT, -- 'yes' | 'no'
    performance_notes TEXT,

    challenges_json TEXT,   -- array of selected challenge tags
    challenges_notes TEXT,

    support_json TEXT,      -- array of selected support/action tags
    support_notes TEXT,

    checklist_json TEXT,    -- [{item, checked}]

    collection_amount REAL DEFAULT 0,
    payment_mode TEXT,
    previous_outstanding REAL DEFAULT 0,
    remaining_outstanding REAL DEFAULT 0,
    reference_number TEXT,   -- cheque/UPI reference
    collection_notes TEXT,

    order_placed TEXT,      -- 'yes' | 'no'
    order_product TEXT,
    order_quantity INTEGER,
    order_value REAL,
    order_expected_delivery TEXT,
    order_notes TEXT,
    previous_order_issue TEXT, -- issue selected against last order, if any
    order_photo TEXT,        -- base64 data URL, bill/order proof
    collection_photo TEXT,   -- base64 data URL, payment proof
    visit_photo TEXT,        -- base64 data URL, clock-in store photo
    visit_location_lat REAL,
    visit_location_lng REAL,

    other_notes TEXT,

    follow_up_required TEXT, -- 'yes' | 'no'
    follow_up_topic TEXT,
    follow_up_date TEXT,
    follow_up_notes TEXT,

    ai_summary TEXT,

    outcome_json TEXT,      -- array of outcome tags
    outcome_notes TEXT,
    next_followup_date TEXT,

    next_visit_required TEXT, -- 'yes' | 'no'
    next_visit_date TEXT,
    next_visit_purpose TEXT,
    next_visit_notes TEXT,

    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_visit_sessions_outlet ON visit_sessions(outlet_code);
  CREATE INDEX IF NOT EXISTS idx_visit_sessions_bdm ON visit_sessions(bdm_code);
  CREATE INDEX IF NOT EXISTS idx_billing_outlet ON billing_monthly(outlet_code);
  CREATE INDEX IF NOT EXISTS idx_legacy_outlet ON visits_legacy(outlet_code);
  CREATE INDEX IF NOT EXISTS idx_legacy_bdm ON visits_legacy(bdm_code);

  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  -- Voice-assisted notes: preserves what the BDM actually said, separately
  -- from what AI cleaned it into, separately from what the BDM confirmed.
  -- Required so a refresh/relogin doesn't lose the distinction between
  -- "what was said" and "what was accepted" - and so voice/AI can never be
  -- the thing that silently wrote the final business record.
  CREATE TABLE IF NOT EXISTS voice_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    visit_id INTEGER NOT NULL,
    field_context TEXT,
    raw_transcript TEXT NOT NULL,
    language TEXT,
    cleaned_text TEXT,
    accepted INTEGER,        -- NULL = undecided, 1 = accepted, 0 = dismissed
    final_value TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_voice_notes_visit ON voice_notes(visit_id);

  -- A BDM's daily beat is a FIXED set of (up to) 10 outlets for that date,
  -- decided once and then worked through — not re-ranked from the full
  -- assigned list every time a visit completes (which would silently
  -- swap in an 11th outlet and inflate "Total" mid-day).
  CREATE TABLE IF NOT EXISTS daily_beats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bdm_code TEXT NOT NULL,
    beat_date TEXT NOT NULL,
    outlet_code TEXT NOT NULL,
    priority_label TEXT,
    priority_score INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(bdm_code, beat_date, outlet_code)
  );
  CREATE INDEX IF NOT EXISTS idx_daily_beats_lookup ON daily_beats(bdm_code, beat_date);
  `);

  // Additive migration for databases created before this column set existed —
  // keeps existing installs (and anyone who already has app.db) working
  // without a full reseed. ALTER TABLE ADD COLUMN is a no-op-safe pattern
  // here since we check pragma table_info first.
  const existingCols = new Set(db.prepare('PRAGMA table_info(visit_sessions)').all().map((c) => c.name));
  const newCols = [
    ['reference_number', 'TEXT'],
    ['collection_notes', 'TEXT'],
    ['order_expected_delivery', 'TEXT'],
    ['order_notes', 'TEXT'],
    ['previous_order_issue', 'TEXT'],
    ['order_photo', 'TEXT'],
    ['collection_photo', 'TEXT'],
    ['visit_photo', 'TEXT'],
    ['visit_location_lat', 'REAL'],
    ['visit_location_lng', 'REAL'],
    ['follow_up_required', 'TEXT'],
    ['follow_up_topic', 'TEXT'],
    ['follow_up_date', 'TEXT'],
    ['follow_up_notes', 'TEXT'],
    ['outcome_notes', 'TEXT'],
    ['next_visit_required', 'TEXT'],
    ['next_visit_date', 'TEXT'],
    ['next_visit_purpose', 'TEXT'],
    ['next_visit_notes', 'TEXT'],
  ];
  for (const [col, type] of newCols) {
    if (!existingCols.has(col)) db.exec(`ALTER TABLE visit_sessions ADD COLUMN ${col} ${type}`);
  }
}
