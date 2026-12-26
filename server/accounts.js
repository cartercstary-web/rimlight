// Accounts: a username, a scrambled password and saved progress. No emails or real names are ever asked for.
import { randomBytes, randomInt, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { checkCode } from '../src/unlock.js';
import { claim, hasPass, release, userKey as key } from './orders.js';
const slow = promisify(scrypt), sha = (s) => createHash('sha256').update(s).digest('hex');
const scramble = async (pw, salt) => (await slow(pw.normalize('NFC'), Buffer.from(salt, 'hex'), 32, { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 })).toString('hex');
const same = (a, b) => { const x = Buffer.from(a, 'hex'), y = Buffer.from(b, 'hex'); return x.length === y.length && timingSafeEqual(x, y); };
const KEEP = 180 * 24 * 3600, TRIES = 8, WAIT = 60 * 1000, MAX = 24000, PARTS = ['shop', 'me', 'season', 'opts'];
const NO = (status, msg) => ({ status, body: { ok: false, msg } });
const BUSY = NO(503, 'Something went wrong saving that. Try again in a moment.');
const nameOk = (n) => typeof n === 'string' && /^[A-Za-z0-9_]{3,16}$/.test(n), passOk = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 100;
// The game maker's username always has everything: Admin, every skin, every star and a billion game coins. Stored scrambled, like the codes.
const MAKER = '772c9bf7563a90a2539242038f9e508a972d267465c28bfbb7a9edd9ed3119dd', levelOf = (u) => (sha(`name:${u.name.toLowerCase()}`) === MAKER ? 2 : u.admin || 0);
// The recovery code is the only way back in after a forgotten password, since no email is kept. Only a scrambled copy is stored.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', plain = (c) => String(c || '').slice(0, 40).toUpperCase().replace(/[^A-Z0-9]/g, '');
const secure = async (u, pass) => { const code = Array.from({ length: 12 }, () => LETTERS[randomInt(LETTERS.length)]).join(''); u.salt = randomBytes(16).toString('hex'); u.hash = await scramble(pass, u.salt); u.rec = await scramble(code, u.salt); return code.match(/.{4}/g).join('-'); };
/** Keeps only the four known parts of a save, and only when small enough. */
function tidy(d) { if (!d || typeof d !== 'object') return null; const o = {}; for (const k of PARTS) if (d[k] && typeof d[k] === 'object') o[k] = d[k]; return JSON.stringify(o).length <= MAX ? o : null; }
const view = (u, now) => ({ ok: true, name: u.name, rev: u.rev, data: u.data, admin: levelOf(u), unlimited: levelOf(u) > 1 || hasPass(u, now) });

export async function account(req, store, now = Date.now()) {
  const b = req.body && typeof req.body === 'object' ? req.body : {}, session = String(req.cookie || '');
  // Reads, changes and writes a record, trying again if another tab wrote first.
  const change = async (k, fn) => { for (let i = 0; i < 4; i++) { const raw = await store.get(k); if (!raw) return null; const u = JSON.parse(raw), out = await fn(u); if (!out.write) return out; if (await store.swap(k, raw, JSON.stringify(u))) return out; } return BUSY; };
  const start = (u) => { const t = randomBytes(24).toString('hex'); u.sessions = [...(u.sessions || []).filter((s) => now - s.at < KEEP * 1000).slice(-9), { h: sha(t), at: now }]; return `${u.name.toLowerCase()}.${t}`; };
  const [who, token] = session.split('.'), signedIn = (u) => !!token && (u.sessions || []).some((s) => s.h === sha(token) && now - s.at < KEEP * 1000);

  if (['signup', 'login', 'delete', 'reset', 'claim'].includes(b.do)) { if (await store.hit(`ip:${sha(String(req.ip)).slice(0, 24)}:${Math.floor(now / WAIT)}`, 120) > 30) return NO(429, 'Too many tries. Wait one minute, then try again.'); }
  if (b.do === 'signup') {
    if (!nameOk(b.name)) return NO(400, 'Usernames are 3 to 16 letters, numbers or underscores.'); if (!passOk(b.pass)) return NO(400, 'Passwords need at least 8 characters.');
    if (b.pass.toLowerCase() === b.name.toLowerCase()) return NO(400, 'Your password can\'t be your username.');
    const level = b.code ? await checkCode(b.code) : 0;
    const u = { name: b.name, rev: 1, data: tidy(b.data) || {}, made: now, fails: 0 }; u.admin = level; const recovery = await secure(u, b.pass);
    const cookie = start(u); return (await store.create(key(b.name), JSON.stringify(u))) ? { status: 200, cookie, body: { ...view(u, now), recovery } } : NO(409, 'That username is taken. Try another one.');
  }
  if (b.do === 'reset') { // a new password for the same username, with all its progress; every other device is logged out
    const bad = NO(401, 'That username or recovery code is not right.'); if (!nameOk(b.name)) return bad; if (!passOk(b.pass)) return NO(400, 'Passwords need at least 8 characters.'); if (b.pass.toLowerCase() === b.name.toLowerCase()) return NO(400, 'Your password can\'t be your username.');
    const raw = await store.get(key(b.name)), code = plain(b.recovery); if (!raw) { await scramble(code, '00'.repeat(16)); return bad; }
    return (await change(key(b.name), async (u) => {
      if (u.lock > now) return NO(429, 'Too many wrong tries. Wait one minute, then try again.');
      if (!u.rec || !same(await scramble(code, u.salt), u.rec)) { u.fails = (u.fails || 0) + 1; if (u.fails >= TRIES) { u.lock = now + WAIT; u.fails = 0; } return { ...bad, write: true }; }
      const recovery = await secure(u, b.pass); u.sessions = []; u.fails = 0; delete u.lock; const cookie = start(u); return { status: 200, cookie, body: { ...view(u, now), recovery }, write: true };
    })) || bad;
  }
  if (b.do === 'login' || b.do === 'delete') {
    const bad = NO(401, 'That username or password is not right.'); if (!nameOk(b.name) || !passOk(b.pass)) return bad;
    const raw = await store.get(key(b.name)); if (!raw) { await scramble(b.pass, '00'.repeat(16)); return bad; }
    const u0 = JSON.parse(raw); if (u0.lock > now) return NO(429, 'Too many wrong passwords. Wait one minute, then try again.');
    const right = same(await scramble(b.pass, u0.salt), u0.hash);
    if (right && b.do === 'delete') { await store.remove(key(b.name)); await release(store, u0); return { status: 200, cookie: '', body: { ok: true } }; }
    return (await change(key(b.name), (u) => { if (!right) { u.fails = (u.fails || 0) + 1; if (u.fails >= TRIES) { u.lock = now + WAIT; u.fails = 0; } return { ...bad, write: true }; } u.fails = 0; delete u.lock; const cookie = start(u); return { status: 200, cookie, body: view(u, now), write: true }; })) || bad;
  }
  const out = { status: 200, cookie: '', body: { ok: false, out: true } }; // not signed in
  if (!nameOk(who) || !token) return b.do === 'logout' ? { status: 200, cookie: '', body: { ok: true } } : { status: 200, body: { ok: false, out: true } };
  if (b.do === 'load') return (await change(key(who), (u) => (signedIn(u) ? { status: 200, body: view(u, now) } : out))) || out;
  if (b.do === 'claim') { // a paid order that did not find its account by itself
    const raw = await store.get(key(who)), u = raw && JSON.parse(raw); if (!u || !signedIn(u)) return out; const no = await claim(store, u.name, b.email, b.order, now); return no ? NO(400, no) : { status: 200, body: view(JSON.parse(await store.get(key(who))), now) };
  }
  if (b.do === 'logout') { await change(key(who), (u) => { u.sessions = (u.sessions || []).filter((s) => s.h !== sha(token)); return { write: true }; }); return { status: 200, cookie: '', body: { ok: true } }; }
  if (b.do === 'save') {
    const data = tidy(b.data); if (!data) return NO(400, 'That save could not be read.'); const admin = b.code ? await checkCode(b.code) : 0;
    return (await change(key(who), (u) => { if (!signedIn(u)) return out; if (b.rev !== u.rev) return { status: 200, body: { ...view(u, now), ok: false, stale: true } }; u.data = data; u.rev++; u.admin = Math.max(u.admin || 0, admin); return { status: 200, body: { ok: true, rev: u.rev, admin: levelOf(u), unlimited: levelOf(u) > 1 || hasPass(u, now) }, write: true }; })) || out;
  }
  return NO(400, 'Unknown request.');
}
