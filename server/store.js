// Where accounts are kept: a small online Redis database, or plain memory while testing.
/** `keep` may load and save the accounts, so a practice copy remembers them after a restart. */
export function memory(keep) {
  const m = new Map(keep?.load() || []), n = new Map(), put = (k, v) => { m.set(k, v); keep?.save([...m]); return true; };
  return { get: async (k) => m.get(k) ?? null, create: async (k, v) => !m.has(k) && put(k, v), swap: async (k, old, v) => m.get(k) === old && put(k, v), remove: async (k) => { m.delete(k); keep?.save([...m]); }, hit: async (k) => { n.set(k, (n.get(k) || 0) + 1); return n.get(k); } };
}
export function redis(url, token) {
  const run = async (...cmd) => { const r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(cmd) }); if (!r.ok) throw new Error(`store ${r.status}`); return (await r.json()).result; };
  return {
    get: (k) => run('GET', k), create: async (k, v) => (await run('SET', k, v, 'NX')) === 'OK', remove: (k) => run('DEL', k),
    swap: async (k, old, v) => (await run('EVAL', "if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2]) return 1 end return 0", 1, k, old, v)) === 1,
    hit: async (k, secs) => { const n = await run('INCR', k); if (n === 1) await run('EXPIRE', k, secs); return n; },
  };
}
/** The database's address and key come from the hosting settings, never from a file. */
export function fromEnv(e) { const url = e.KV_REST_API_URL || e.UPSTASH_REDIS_REST_URL, token = e.KV_REST_API_TOKEN || e.UPSTASH_REDIS_REST_TOKEN; return url && token ? redis(url, token) : null; }
