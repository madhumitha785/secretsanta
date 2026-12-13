import crypto from 'node:crypto';
import { NAMES, redis } from './_lib.js';

// Organiser only (needs ADMIN_KEY). Never reveals any pair.
//  { key, name }            -> free one name so the right person can draw again
//  { key, all: true }       -> wipe everything and make a brand new draw
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const admin = process.env.ADMIN_KEY || '';
  const key = String(req.body?.key || '');
  const ok = admin && key.length === admin.length && crypto.timingSafeEqual(Buffer.from(key), Buffer.from(admin));
  if (!ok) return res.status(403).json({ error: 'Wrong organiser key.' });

  try {
    if (req.body?.all === true) {
      const hashes = await redis('MGET', ...NAMES.map(n => 'santa:name:' + n));
      const keys = ['santa:pairs', ...NAMES.map(n => 'santa:name:' + n), ...hashes.filter(Boolean).map(h => 'santa:email:' + h)];
      await redis('DEL', ...keys);
      return res.status(200).json({ ok: true, message: 'Everything wiped. A brand new draw will be made on the next reveal.' });
    }
    const name = String(req.body?.name || '').toLowerCase();
    if (!NAMES.includes(name)) return res.status(400).json({ error: 'Unknown name.' });
    const h = await redis('GET', 'santa:name:' + name);
    if (!h) return res.status(200).json({ ok: true, message: `${name} has not drawn yet.` });
    await redis('DEL', 'santa:name:' + name, 'santa:email:' + h);
    return res.status(200).json({ ok: true, message: `${name} can draw again. Their match is unchanged.` });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
