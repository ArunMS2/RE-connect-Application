import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

// The source data has no login credentials for BDMs or managers. As an
// explicit, documented assumption: any BDM can log in with their phone
// number from bdms.csv and password "bdm1234"; the manager logs in with
// phone "manager" and password "manager123". This is a stand-in for real
// auth (e.g. OTP or SSO) which was out of scope for this exercise.
router.post('/login', (req, res) => {
  const { phone, password } = req.body || {};
  if (!phone || !password) return res.status(400).json({ error: 'phone and password required' });

  if (phone === 'manager' && password === 'manager123') {
    return res.json({ role: 'manager', user: { name: 'Regional Manager' } });
  }

  const bdm = db.prepare('SELECT * FROM bdms WHERE phone = ?').get(String(phone).replace(/\D/g, '').slice(-10));
  if (bdm && password === 'bdm1234') {
    return res.json({ role: 'bdm', user: bdm });
  }
  return res.status(401).json({ error: 'Invalid phone or password' });
});

export default router;
