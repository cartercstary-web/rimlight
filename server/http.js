import { account } from './accounts.js';
const COOKIE = 'rimlight_session', LIFE = 180 * 24 * 3600;
const read = (req) => new Promise((ok, no) => { let s = ''; req.on('data', (c) => { s += c; if (s.length > 40000) { no(new Error('big')); req.destroy(); } }); req.on('end', () => ok(s)); req.on('error', no); });
export async function handle(req, res, store, pay = false) {
  const send = (status, body) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(body)); };
  if (req.method === 'GET') return send(200, { ready: !!store, pay: !!store && !!pay });
  if (req.method !== 'POST') return send(405, { ok: false });
  if (!store) return send(503, { ok: false, msg: 'Accounts are not switched on yet.' });
  try {
    let from = ''; try { from = new URL(req.headers.origin).host; } catch { /* no origin */ }
    if (from !== req.headers.host || !/^application\/json/.test(req.headers['content-type'] || '')) return send(403, { ok: false, msg: 'Open the game to use your account.' });
    const body = req.body !== undefined ? (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) : JSON.parse(await read(req));
    const cookie = (req.headers.cookie || '').split(/; */).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1), ip = req.headers['x-real-ip'] || req.socket?.remoteAddress || '';
    const r = await account({ body, cookie, ip }, store);
    if (r.cookie !== undefined) res.setHeader('set-cookie', `${COOKIE}=${r.cookie}; Path=/api/; HttpOnly; Secure; SameSite=Strict; Max-Age=${r.cookie ? LIFE : 0}`);
    send(r.status, r.body);
  } catch { send(500, { ok: false, msg: 'Something went wrong. Try again in a moment.' }); }
}
