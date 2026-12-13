import crypto from 'node:crypto';

export const NAMES = ['rima', 'sujana', 'tanu', 'sourav', 'sanjana', 'madhumitha', 'avisheik', 'raj'];

// Pairs that must never happen: [giver, receiver]
const FORBIDDEN = [['avisheik', 'madhumitha']];

// Vercel may add the Upstash settings with a prefix (e.g. STORAGE_KV_REST_API_URL),
// so look for any variable with the right ending.
const envEnding = (...ends) => {
  const k = Object.keys(process.env).find(k => ends.some(e => k.endsWith(e)) && !k.includes('READ_ONLY'));
  return k ? process.env[k] : undefined;
};
const URL_ = envEnding('KV_REST_API_URL', 'REDIS_REST_URL');
const TOKEN = envEnding('KV_REST_API_TOKEN', 'REDIS_REST_TOKEN');

// Minimal Upstash Redis REST client: redis('SET', 'key', 'value', 'NX')
export async function redis(...cmd) {
  if (!URL_ || !TOKEN) {
    const seen = Object.keys(process.env).filter(k => /KV|REDIS|UPSTASH/.test(k));
    throw new Error('Database is not connected. In Vercel, open Storage, connect Upstash for Redis to this project, then Redeploy.'
      + (seen.length ? ' Found settings: ' + seen.join(', ') : ' No database settings found.'));
  }
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

// One random loop through everyone: nobody gets themselves, no two people swap.
function makeDraw() {
  for (;;) {
    const order = [...NAMES];
    for (let i = order.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    const pairs = {};
    order.forEach((g, i) => { pairs[g] = order[(i + 1) % order.length]; });
    if (!FORBIDDEN.some(([g, r]) => pairs[g] === r)) return pairs;
  }
}

// The draw is made on the server the first time it is needed and stored.
// Nobody, the organiser included, ever sees the full list.
export async function getPairs() {
  let p = await redis('GET', 'santa:pairs');
  if (!p) {
    await redis('SET', 'santa:pairs', JSON.stringify(makeDraw()), 'NX');
    p = await redis('GET', 'santa:pairs');
  }
  return JSON.parse(p);
}

export const hashEmail = e => crypto.createHash('sha256').update('secret-santa|' + e).digest('hex');
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
