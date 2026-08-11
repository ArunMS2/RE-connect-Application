import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'csv-parse/sync';
import { db, initSchema, withTransaction } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');

function readCsv(file) {
  const raw = fs.readFileSync(path.join(DATA_DIR, file), 'utf8');
  return parse(raw, { columns: true, skip_empty_lines: true, trim: true });
}

// --- normalizers for messy real-world source data ---

function normDate(d) {
  if (!d) return null;
  d = String(d).trim();
  // already ISO: 2020-11-17
  let m = d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return d;
  // DD/MM/YYYY
  m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

function normPhone(p) {
  if (!p) return null;
  const digits = String(p).replace(/\D/g, '');
  const last10 = digits.slice(-10);
  return last10.length === 10 ? last10 : (digits || null);
}

function normStatus(s) {
  if (!s) return 'Unknown';
  const v = String(s).trim().toLowerCase();
  if (v === 'active') return 'Active';
  if (v === 'dormant') return 'Dormant';
  if (v === 'hold') return 'Hold';
  if (v === 'inactive') return 'Inactive';
  return 'Unknown';
}

function normTown(t) {
  if (!t) return 'Unknown';
  const v = t.trim();
  const map = { madras: 'Chennai', trichy: 'Tiruchirappalli' };
  const lower = v.toLowerCase();
  const mapped = map[lower] || v;
  return mapped
    .toLowerCase()
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function normCreditDays(c) {
  if (!c) return { credit_days: 0, is_cod: 1 };
  const v = String(c).trim().toLowerCase();
  if (v === 'cod' || v === '0') return { credit_days: 0, is_cod: 1 };
  const m = v.match(/(\d+)/);
  return { credit_days: m ? parseInt(m[1], 10) : 0, is_cod: 0 };
}

function run() {
  initSchema();

  const already = db.prepare("SELECT value FROM meta WHERE key='seeded'").get();
  if (already) {
    console.log('DB already seeded, skipping. (delete backend/data/app.db to reseed)');
    return;
  }

  console.log('Seeding database from CSV files...');

  // BDMs
  const bdmsCsv = readCsv('bdms.csv');
  const insBdm = db.prepare(`INSERT OR REPLACE INTO bdms (bdm_code,name,territory,phone,joined_date)
    VALUES (@code,@name,@territory,@phone,@joined)`);
  const bdmTx = () => {
    for (const r of bdmsCsv) {
      insBdm.run({
        code: r['BDM Code'],
        name: r['Name'],
        territory: normTown(r['Territory']),
        phone: normPhone(r['Phone']),
        joined: normDate(r['Joined']),
      });
    }
  };
  withTransaction(bdmTx);
  console.log(`  bdms: ${bdmsCsv.length}`);

  // Outlets
  const outletsCsv = readCsv('outlets.csv');
  const insOutlet = db.prepare(`INSERT OR REPLACE INTO outlets
    (outlet_code,name,type,town,owner_name,phone,onboarded_date,credit_days,is_cod,latitude,longitude,status,assigned_bdm_code)
    VALUES (@code,@name,@type,@town,@owner,@phone,@onboarded,@credit_days,@is_cod,@lat,@lng,@status,@bdm)`);

  const territoryToBdm = {};
  for (const b of db.prepare('SELECT bdm_code, territory FROM bdms').all()) {
    territoryToBdm[b.territory] = b.bdm_code;
  }
  const bdmCodes = Object.values(territoryToBdm);
  let rrIndex = 0;

  const outletTx = () => {
    for (const r of outletsCsv) {
      const town = normTown(r['Town']);
      const credit = normCreditDays(r['Credit Days']);
      let bdm = territoryToBdm[town];
      if (!bdm) {
        bdm = bdmCodes[rrIndex % bdmCodes.length];
        rrIndex++;
      }
      insOutlet.run({
        code: r['Outlet Code'],
        name: r['Outlet Name'],
        type: r['Type'] || 'General Trade',
        town,
        owner: r['Owner Name'] || null,
        phone: normPhone(r['Phone']),
        onboarded: normDate(r['Onboarded']),
        credit_days: credit.credit_days,
        is_cod: credit.is_cod,
        lat: r['Latitude'] ? parseFloat(r['Latitude']) : null,
        lng: r['Longitude'] ? parseFloat(r['Longitude']) : null,
        status: normStatus(r['Status']),
        bdm,
      });
    }
  };
  withTransaction(outletTx);
  console.log(`  outlets: ${outletsCsv.length}`);

  // Billing
  const billingCsv = readCsv('billing-monthly.csv');
  const insBilling = db.prepare(`INSERT OR IGNORE INTO billing_monthly (outlet_code, month, units, value)
    VALUES (@code,@month,@units,@value)`);
  const billingTx = () => {
    for (const r of billingCsv) {
      insBilling.run({
        code: r['Outlet Code'],
        month: r['Month'],
        units: parseInt(r['Units'], 10) || 0,
        value: parseFloat(r['Value']) || 0,
      });
    }
  };
  withTransaction(billingTx);
  console.log(`  billing rows: ${billingCsv.length}`);

  // Legacy visits
  const visitsCsv = readCsv('visit-log.csv');
  const insVisit = db.prepare(`INSERT OR REPLACE INTO visits_legacy
    (visit_id,bdm_code,bdm_name,outlet_code,outlet_name,visit_date,check_in,duration_mins,purpose,remarks)
    VALUES (@id,@bdm_code,@bdm_name,@outlet_code,@outlet_name,@date,@checkin,@dur,@purpose,@remarks)`);
  const visitTx = () => {
    for (const r of visitsCsv) {
      insVisit.run({
        id: r['Visit ID'],
        bdm_code: r['BDM Code'],
        bdm_name: r['BDM Name'],
        outlet_code: r['Outlet Code'],
        outlet_name: r['Outlet Name'],
        date: normDate(r['Visit Date']),
        checkin: r['Check In'] || null,
        dur: r['Duration (mins)'] ? parseInt(r['Duration (mins)'], 10) : null,
        purpose: (r['Purpose'] || '').trim(),
        remarks: r['Remarks'] || null,
      });
    }
  };
  withTransaction(visitTx);
  console.log(`  legacy visits: ${visitsCsv.length}`);

  db.prepare("INSERT OR REPLACE INTO meta (key,value) VALUES ('seeded','true')").run();
  console.log('Seed complete.');
}

run();
