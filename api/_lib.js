import crypto from 'node:crypto';

export const NAMES = ['rima', 'sujana', 'tanu', 'sourav', 'sanjana', 'madhumitha', 'avisheik', 'raj'];

// Pairs that must never happen: [giver, receiver]
const FORBIDDEN = [['avisheik', 'madhumitha']];

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

// Minimal Upstash Redis REST client: redis('SET', 'key', 'value', 'NX')
export async function redis(...cmd) {
  if (!URL_ || !TOKEN) throw new Error('Database is not connected. Add Upstash Redis in Vercel > Storage.');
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
