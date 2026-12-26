// Keeps this browser and your account in step. Without an account, everything simply stays in this browser.
import { merge } from './progress.js';
const KEYS = { opts: 'rimlight', shop: 'rimlight-shop', season: 'rimlight-season', me: 'rimlight-me' }, CODE = 'rimlight-code', MARK = 'rimlight-acct', GUEST = 'rimlight-guest', ALL = [...Object.values(KEYS), CODE];
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
const text = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
export const collect = () => { const o = {}; for (const [k, key] of Object.entries(KEYS)) { const v = get(key); if (v && typeof v === 'object') o[k] = v; } return o; };
const wipe = () => ALL.forEach((k) => localStorage.removeItem(k)), fill = (d) => { for (const [k, key] of Object.entries(KEYS)) if (d?.[k]) put(key, d[k]); };
/** Who is signed in here: { name, rev, admin, last }, or null for a guest. */
export let who = get(MARK); let busy = false, waiting = null;
const mark = (m) => { who = m; if (m) put(MARK, m); else localStorage.removeItem(MARK); };
async function ask(body, quick) {
  try { const r = await fetch('/api/account', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: !!quick }); return { status: r.status, ...(await r.json()) }; } catch { return { ok: false, off: true, msg: 'You seem to be offline. Try again in a moment.' }; }
}
/** True once purchases can reach accounts. Nobody is sent to checkout before that. */
export let pay = false;
export const ready = async () => { try { const r = await (await fetch('/api/account')).json(); pay = !!r.pay; return !!r.ready; } catch { return false; } };
const synced = (r, d) => mark({ name: r.name, rev: r.rev, admin: +r.admin || 0, vip: !!r.unlimited, last: JSON.stringify(d) });
/** A new account starts with whatever you have already earned in this browser. */
export async function signUp(name, pass) { const data = collect(), r = await ask({ do: 'signup', name, pass, data, code: text(CODE) || undefined }); if (r.ok) { localStorage.removeItem(CODE); synced(r, data); } return r; }
/** Logging in brings your own progress. Whatever a guest had here is set aside, and comes back when you log out. */
export const logIn = async (name, pass) => enter(await ask({ do: 'login', name, pass }));
/** A forgotten password: the recovery code sets a new one. The username and its progress stay the same. */
export const reset = async (name, recovery, pass) => enter(await ask({ do: 'reset', name, recovery, pass }));
function enter(r) {
  if (!r.ok) return r;
  let d = r.data; if (who && who.name === r.name) d = merge(r.data, collect()); else if (!who) { const g = {}; for (const k of ALL) if (text(k) !== null) g[k] = text(k); put(GUEST, g); }
  wipe(); fill(d); synced(r, r.data); return r;
}
/** Sends anything new. Resolves true when the account has everything. */
export async function push(quick) {
  if (!who || busy || waiting) return false; const now0 = get(MARK); if (now0?.name !== who.name) return false; who = now0; // another tab may have saved, or logged out
  const data = collect(), now = JSON.stringify(data), code = text(CODE); if (now === who.last && !code) return true;
  busy = true; const was = who, r = await ask({ do: 'save', rev: who.rev, data, code: code || undefined }, quick); busy = false; if (who !== was) return false;
  if (r.ok) { if (code) localStorage.removeItem(CODE); mark({ ...who, rev: r.rev, last: now, admin: +r.admin || 0, vip: !!r.unlimited }); return true; }
  if (r.stale) waiting = r; return false;
}
/** Looks for newer progress from another device. */
export async function pull() { if (!who) return 'guest'; const r = await ask({ do: 'load' }); if (r.out) return 'out'; if (r.ok && (r.rev !== who.rev || (+r.admin || 0) !== (+who.admin || 0) || !!r.unlimited !== !!who.vip)) waiting = r; return r.ok ? 'in' : 'off'; }
/** True when a purchase has arrived but this page does not show it yet. */
export const arrived = () => !!waiting?.unlimited && !who?.vip;
export async function claim(email, order) { const r = await ask({ do: 'claim', email, order }); if (r.ok) waiting = r; return r; }
/** Puts newer progress in place. Call only between games; returns true when the page should start again. */
export function settle() { if (!waiting || !who) return false; const r = waiting, mine = collect(), d = JSON.stringify(mine) === who.last ? r.data : merge(r.data, mine); waiting = null; Object.values(KEYS).forEach((k) => localStorage.removeItem(k)); fill(d); synced(r, r.data); return true; }
function goGuest() { wipe(); const g = get(GUEST); if (g) for (const k of ALL) if (typeof g[k] === 'string') localStorage.setItem(k, g[k]); localStorage.removeItem(GUEST); mark(null); }
export async function logOut() { if (!(await push()) && !(await push())) return { ok: false, msg: 'Your latest progress is not saved yet, so you are still logged in. Try again in a moment.' }; const r = await ask({ do: 'logout' }); if (r.ok) goGuest(); return r; }
export async function erase(pass) { const r = await ask({ do: 'delete', name: who.name, pass }); if (r.ok) goGuest(); return r; }
