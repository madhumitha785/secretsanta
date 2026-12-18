import { NAMES, redis } from './_lib.js';

// Checks the draw is fair WITHOUT revealing any pair: only yes/no answers.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const raw = await redis('GET', 'santa:pairs');
    if (!raw) return res.status(200).json({ drawMade: false, note: 'The draw is made when the first person reveals.' });
    const p = JSON.parse(raw);
    const givers = Object.keys(p), receivers = Object.values(p);
    // follow the chain from one person: a single loop visits all 8 before returning
    let n = givers[0], steps = 0;
    do { n = p[n]; steps++; } while (n && n !== givers[0] && steps <= NAMES.length);
    // sign-ups: each drawn name holds an email fingerprint that points back to that name
    const held = await redis('MGET', ...NAMES.map(x => 'santa:name:' + x));
    const drawnCount = held.filter(Boolean).length;
    const back = await Promise.all(NAMES.map((x, i) => held[i] ? redis('GET', 'santa:email:' + held[i]) : null));
    const emailKeys = await redis('KEYS', 'santa:email:*');
    return res.status(200).json({
      drawMade: true,
      peopleWhoHaveDrawn: drawnCount + ' of ' + NAMES.length,
      eachNameLinkedToItsOwnEmail: NAMES.every((x, i) => !held[i] || back[i] === x),
      noEmailUsedTwice: new Set(held.filter(Boolean)).size === drawnCount,
      noLeftoverEmails: emailKeys.length === drawnCount,
      onlyKnownNamesInDraw: givers.every(g => NAMES.includes(g)) && receivers.every(r => NAMES.includes(r)),
      everyoneGives: NAMES.every(x => givers.includes(x)) && givers.length === NAMES.length,
      everyoneGetsExactlyOneGift: NAMES.every(x => receivers.filter(r => r === x).length === 1),
      nobodyGetsThemselves: givers.every(g => p[g] !== g),
      noTwoPeopleSwap: givers.every(g => p[p[g]] !== g),
      avisheikDoesNotGetMadhumitha: p.avisheik !== 'madhumitha',
      oneBigLoopThroughAll8: steps === NAMES.length,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
