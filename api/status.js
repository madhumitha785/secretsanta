import { NAMES, redis } from './_lib.js';

// Who has drawn (never who they got).
export default async function handler(req, res) {
  try {
    const vals = await redis('MGET', ...NAMES.map(n => 'santa:name:' + n));
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ names: NAMES, drawn: NAMES.filter((_, i) => vals[i]) });
  } catch (err) {
    return res.status(500).json({ error: err.message, names: NAMES, drawn: [] });
  }
}
