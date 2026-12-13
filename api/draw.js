import { NAMES, EMAIL_RE, redis, getPairs, hashEmail } from './_lib.js';

const cap = n => n[0].toUpperCase() + n.slice(1);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const name = String(req.body?.name || '').trim().toLowerCase();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!NAMES.includes(name)) return res.status(400).json({ error: 'Choose your name from the list.' });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  const h = hashEmail(email);

  try {
    const pairs = await getPairs();
    const nameKey = 'santa:name:' + name, emailKey = 'santa:email:' + h;
    const holder = await redis('GET', nameKey);

    if (holder && holder !== h) {
      return res.status(409).json({ error: `${cap(name)} has already drawn with a different email. Use the same email as before, or tell the organiser.` });
    }
    if (!holder) {
      const used = await redis('GET', emailKey);
      if (used && used !== name) return res.status(409).json({ error: 'This email has already been used for the draw.' });
      await redis('SET', emailKey, name, 'NX');
      if ((await redis('GET', emailKey)) !== name) return res.status(409).json({ error: 'This email has already been used for the draw.' });
      await redis('SET', nameKey, h, 'NX');
      if ((await redis('GET', nameKey)) !== h) {
        await redis('DEL', emailKey);
        return res.status(409).json({ error: `${cap(name)} has just been drawn by someone else. Tell the organiser.` });
      }
    }
    return res.status(200).json({ name, receiver: pairs[name] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
