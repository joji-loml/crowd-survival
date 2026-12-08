// Vercel serverless function: global leaderboard backed by Upstash Redis (REST).
const crypto = require('crypto');
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const SECRET = process.env.SCORE_SECRET || '';
const ADMIN = process.env.ADMIN_KEY || '';
const MAX = { r1: 3000, r2: 3600, r3: 4500, t: 11100 }; // theoretical maxima per board
const MIN_SEC = 7; // a round cannot be cleared faster than this

async function rd(cmds) {
  const r = await fetch(URL_ + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).map((x) => x.result);
}
const sig = (ts, pid) => crypto.createHmac('sha256', SECRET).update(ts + ':' + pid).digest('hex').slice(0, 32);
const clean = (n) => String(n || 'Player').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) || 'Player';

async function top(b, n, pid) {
  const z = (await rd([['ZREVRANGE', 'lb:' + b, 0, n - 1, 'WITHSCORES']]))[0] || [];
  const ids = [], sc = [];
  for (let i = 0; i < z.length; i += 2) { ids.push(z[i]); sc.push(Number(z[i + 1])); }
  const names = ids.length ? (await rd([['HMGET', 'names', ...ids]]))[0] : [];
  return ids.map((id, i) => ({ id, n: names[i] || 'Player', s: sc[i], you: id === pid }));
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) return res.status(503).json({ error: 'storage not configured' });
  try {
    const q = req.query || {};
    if (req.method === 'GET') {
      if (q.a === 'start') {
        const pid = String(q.pid || '').slice(0, 64), ts = Date.now();
        return res.json({ tok: SECRET ? ts + '.' + sig(ts, pid) : '' });
      }
      if (q.a === 'admin' || q.a === 'del') {
        if (!ADMIN || q.k !== ADMIN) return res.status(403).json({ error: 'forbidden' });
        if (q.a === 'del') {
          const pid = String(q.pid || '');
          await rd([['ZREM', 'lb:r1', pid], ['ZREM', 'lb:r2', pid], ['ZREM', 'lb:r3', pid], ['ZREM', 'lb:t', pid], ['HDEL', 'names', pid]]);
          return res.json({ ok: true });
        }
        return res.json({ rows: await top('t', 100, '') }); // includes ids: use ?a=del&pid=...&k=...
      }
      if (!MAX[q.b]) return res.status(400).json({ error: 'bad board' });
      const n = Math.min(Math.max(parseInt(q.n, 10) || 10, 1), 100);
      const rows = (await top(q.b, n, String(q.pid || ''))).map(({ n, s, you }) => ({ n, s, you }));
      return res.json({ rows });
    }
    if (req.method === 'POST') {
      const { pid, nick, b, s, tok } = req.body || {};
      if (!MAX[b] || !Number.isInteger(s) || s < 0 || s > MAX[b]) return res.status(400).json({ error: 'bad score' });
      if (typeof pid !== 'string' || pid.length < 8 || pid.length > 64) return res.status(400).json({ error: 'bad id' });
      const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0];
      if ((await rd([['SET', 'rl:' + ip, 1, 'EX', 2, 'NX']]))[0] !== 'OK') return res.status(429).json({ error: 'slow down' });
      if (SECRET) {
        const [ts, sg] = String(tok || '').split('.');
        const age = (Date.now() - Number(ts)) / 1000;
        if (!ts || sg !== sig(ts, pid) || age < MIN_SEC || age > 900) return res.status(400).json({ error: 'bad token' });
        if ((await rd([['SET', 'used:' + tok + ':' + b, 1, 'EX', 1000, 'NX']]))[0] !== 'OK') return res.status(409).json({ error: 'used' });
      }
      if (b === 't') { // a total can never exceed the sum of the player's best rounds
        const g = await rd([['ZSCORE', 'lb:r1', pid], ['ZSCORE', 'lb:r2', pid], ['ZSCORE', 'lb:r3', pid]]);
        if (s > g.reduce((a, x) => a + (Number(x) || 0), 0)) return res.status(400).json({ error: 'inconsistent' });
      }
      await rd([['ZADD', 'lb:' + b, 'GT', s, pid], ['HSET', 'names', pid, clean(nick)]]);
      return res.json({ ok: true });
    }
    res.status(405).json({ error: 'method' });
  } catch (e) {
    res.status(500).json({ error: 'server' });
  }
};
