// Joins two saves, so nothing you earned on one device is lost on another.
const obj = (x) => (x && typeof x === 'object' ? x : null), list = (x) => (Array.isArray(x) ? x : []), num = (x) => (Number.isFinite(x) ? x : 0);
export function merge(cloud, local) {
  const c = obj(cloud) || {}, l = obj(local) || {}, a = obj(c.shop), b = obj(l.shop), s = obj(c.season), t = obj(l.season), out = {};
  if (a || b) { const x = a || {}, y = b || {}; out.shop = { ...x, ...y, coins: Math.max(num(x.coins), num(y.coins)), owned: [...new Set([...list(x.owned), ...list(y.owned)])], stars: [...new Set([...list(x.stars), ...list(y.stars)])], wear: { ...obj(x.wear), ...obj(y.wear) } }; }
  if (s || t) out.season = { now: obj(t?.now) || obj(s?.now), titles: Math.max(num(s?.titles), num(t?.titles)), ...(s?.ice || t?.ice ? { ice: { now: obj(t?.ice?.now) || obj(s?.ice?.now), titles: Math.max(num(s?.ice?.titles), num(t?.ice?.titles)) } } : {}), ...(s?.base || t?.base ? { base: { now: obj(t?.base?.now) || obj(s?.base?.now), titles: Math.max(num(s?.base?.titles), num(t?.base?.titles)) } } : {}), ...(s?.grid || t?.grid ? { grid: { now: obj(t?.grid?.now) || obj(s?.grid?.now), titles: Math.max(num(s?.grid?.titles), num(t?.grid?.titles)) } } : {}) };
  const me = obj(l.me) || obj(c.me), opts = obj(l.opts) || obj(c.opts); if (me) out.me = me; if (opts) out.opts = opts; return out;
}
