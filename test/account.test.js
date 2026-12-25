import assert from 'node:assert/strict';
import { account } from '../server/accounts.js';
import { memory } from '../server/store.js';
import { merge } from '../src/progress.js';
const s = memory(); let ip = 0; const go = (body, cookie, now) => account({ body, cookie, ip: ip++ }, s, now);
let r = await go({ do: 'signup', name: 'Zed_1', pass: 'longenough', data: { shop: { coins: 500 }, evil: { a: 1 } } }); assert(r.body.ok && r.cookie); const c1 = r.cookie;
assert(!('evil' in r.body.data)); const raw = await s.get('user:zed_1'); assert(!raw.includes('longenough') && !raw.includes(c1.split('.')[1]), 'nothing secret is stored in the open');
assert.equal((await go({ do: 'signup', name: 'zed_1', pass: 'longenough' })).status, 409);
for (const [n, p] of [['a', 'longenough'], ['bad name', 'longenough'], ['okname', 'short'], [{}, []], ['samesame', 'SameSame']]) assert.equal((await go({ do: 'signup', name: n, pass: p })).status, 400);
assert.equal((await go({ do: 'login', name: 'Zed_1', pass: 'wrongwrong' })).status, 401); assert.equal((await go({ do: 'login', name: 'nobody', pass: 'wrongwrong' })).status, 401);
r = await go({ do: 'login', name: 'ZED_1', pass: 'longenough' }); assert(r.body.ok && r.body.data.shop.coins === 500); const c2 = r.cookie;
r = await go({ do: 'save', rev: 1, data: { shop: { coins: 900 } } }, c1); assert(r.body.ok && r.body.rev === 2);
r = await go({ do: 'save', rev: 1, data: { shop: { coins: 1 } } }, c2); assert(r.body.stale && r.body.data.shop.coins === 900, 'an old copy never overwrites a newer one');
assert((await go({ do: 'load' }, c2)).body.data.shop.coins === 900); for (const bad of ['', 'zed_1.', 'zed_1.abc', 'x.y', '__proto__.a']) assert((await go({ do: 'load' }, bad)).body.out);
assert.equal((await go({ do: 'save', rev: 2, data: { shop: { x: 'a'.repeat(30000) } } }, c2)).status, 400);
assert(!(await go({ do: 'save', rev: 2, data: {}, code: 'nope123' }, c2)).body.admin); assert(!(await go({ do: 'load' }, c2)).body.admin);
assert.equal((await go({ do: 'save', rev: 3, data: {}, code: 'admin' }, c2)).body.admin, 1, 'the player code never brings the billion'); assert.equal((await go({ do: 'load' }, c2)).body.admin, 1);
await go({ do: 'logout' }, c1); assert((await go({ do: 'load' }, c1)).body.out); assert((await go({ do: 'load' }, c2)).body.ok);
const T = Date.now(); for (let i = 0; i < 8; i++) await go({ do: 'login', name: 'Zed_1', pass: 'wrongwrong' }, '', T); // eight wrong passwords lock the account for one minute, no longer
assert.equal((await go({ do: 'login', name: 'Zed_1', pass: 'longenough' }, '', T + 59000)).status, 429); assert((await go({ do: 'login', name: 'Zed_1', pass: 'longenough' }, '', T + 60000)).body.ok);
let n429 = 0; for (let i = 0; i < 34; i++) if ((await account({ body: { do: 'login', name: 'x', pass: 'y' }, ip: 'same' }, s, T)).status === 429) n429++; assert.equal(n429, 4);
assert.equal((await go({ do: 'delete', name: 'Zed_1', pass: 'nopenope1' })).status, 401); assert((await go({ do: 'delete', name: 'Zed_1', pass: 'longenough' }, '', Date.now() + 700000)).body.ok); assert((await go({ do: 'load' }, c2)).body.out);
const m = merge({ shop: { coins: 10, owned: ['a'], stars: ['x'], wear: { p: 'a' } }, season: { titles: 2, now: null }, me: { name: 'C' } }, { shop: { coins: 50, owned: ['b'], stars: [], wear: { p: 'b' } }, season: { titles: 1, now: { r: 1 } } });
assert.deepEqual([m.shop.coins, m.shop.owned, m.shop.stars, m.shop.wear.p, m.season.titles, m.season.now.r, m.me.name], [50, ['a', 'b'], ['x'], 'b', 2, 1, 'C']); assert.deepEqual(merge(null, null), {});
// One username, one person: even when several sign up at the same moment, in any mix of capitals.
const rush = await Promise.all(['Same_Name', 'same_name', 'SAME_NAME', 'Same_name', 'sAME_nAME'].map((name) => go({ do: 'signup', name, pass: 'longenough' }))); assert.equal(rush.filter((q) => q.body.ok).length, 1); assert.equal(rush.filter((q) => q.status === 409).length, 4);
assert.equal((await go({ do: 'signup', name: 'Somebody', pass: 'longenough', data: { shop: { coins: 100 } } })).body.admin, 0, 'an ordinary username gets nothing extra');
// Forgotten password: the recovery code sets a new one, and the username and progress stay.
r = await go({ do: 'signup', name: 'Forgetful', pass: 'firstpass1', data: { shop: { coins: 640 } } }); const rc = r.body.recovery, old = r.cookie; assert.match(rc, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/); assert(!(await s.get('user:forgetful')).includes(rc.replace(/-/g, '')));
for (const w of ['', undefined, 'AAAA-AAAA-AAAA', { a: 1 }]) assert.equal((await go({ do: 'reset', name: 'Forgetful', recovery: w, pass: 'secondpass2' })).status, 401); assert.equal((await go({ do: 'reset', name: 'nobody_here', recovery: rc, pass: 'secondpass2' })).status, 401); assert.equal((await go({ do: 'reset', name: 'Forgetful', recovery: rc, pass: 'short' })).status, 400);
r = await go({ do: 'reset', name: 'forgetful', recovery: rc.toLowerCase().replace(/-/g, ' '), pass: 'secondpass2' }); assert(r.body.ok && r.body.name === 'Forgetful' && r.body.data.shop.coins === 640 && r.body.recovery !== rc);
assert((await go({ do: 'load' }, old)).body.out, 'other devices are logged out'); assert((await go({ do: 'load' }, r.cookie)).body.ok); assert.equal((await go({ do: 'login', name: 'Forgetful', pass: 'firstpass1' })).status, 401); assert((await go({ do: 'login', name: 'Forgetful', pass: 'secondpass2' })).body.ok);
assert.equal((await go({ do: 'reset', name: 'Forgetful', recovery: rc, pass: 'thirdpass3' })).status, 401, 'a used code never works again'); const T2 = Date.now(); for (let i = 0; i < 8; i++) await go({ do: 'reset', name: 'Forgetful', recovery: 'WRONG', pass: 'thirdpass3' }, '', T2); assert.equal((await go({ do: 'reset', name: 'Forgetful', recovery: r.body.recovery, pass: 'thirdpass3' }, '', T2 + 1000)).status, 429); assert((await go({ do: 'reset', name: 'Forgetful', recovery: r.body.recovery, pass: 'thirdpass3' }, '', T2 + 61000)).body.ok);
console.log('accounts ok');
