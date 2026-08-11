import { Router } from 'express';
import { cleanNote } from '../ai.js';

const router = Router();

// AI #2 Note Cleanup — stateless, no DB write. The BDM's original text is
// never touched server-side; the frontend shows both versions and only
// overwrites the field on explicit Accept.
router.post('/clean-note', async (req, res) => {
  const { text, context } = req.body || {};
  if (!text || !text.trim()) return res.status(400).json({ error: 'text required' });
  const { text: cleaned, source } = await cleanNote(text, context);
  res.json({ original: text, cleaned, source });
});

export default router;
