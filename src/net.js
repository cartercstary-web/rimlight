// Browser-to-browser connection. PeerJS's free public service only introduces the two players; the game then runs directly between them.
const ICE = globalThis.document?.body?.dataset.sport === 'hockey' ? 'ice-' : globalThis.document?.body?.dataset.sport === 'baseball' ? 'base-' : globalThis.document?.body?.dataset.sport === 'football' ? 'grid-' : '';
const PRE = `rimlight-${ICE}v1-`, ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
// Random matches: whoever looks first waits at a numbered spot, and the next person to look finds that spot taken and joins them.
const SPOT = `rimlight-${/^(localhost|127\.0\.0\.1)$/.test(globalThis.location?.hostname) ? 'dev' : 'open'}-${ICE}1-`, SPOTS = 6;
const LOCAL = () => (import.meta.env?.DEV && globalThis.__peer) || {}; // a private matching service, for testing only
const makeCode = () => Array.from(crypto.getRandomValues(new Uint32Array(5)), (n) => ABC[n % ABC.length]).join('');
const MSG = { 'peer-unavailable': 'No game found with that code. Check it, or ask for a new link.', 'browser-incompatible': 'This browser cannot play online. Try the latest Chrome, Edge, Firefox or Safari.', network: 'Could not reach the matchmaking service. Check your internet, or wait a while and try again.' };

export class Link {
  /** on: { code, open, message, fail } */
  constructor(role, on) { this.role = role; this.random = role === 'find'; this.on = on; this.conn = null; this.dead = false; this.seen = 0; }
  async start(code, tries = 0) {
    let Peer; try { ({ Peer } = await import('peerjs')); } catch { return this.fail(MSG.network); }
    if (this.dead) return; const host = this.role === 'host', id = host ? makeCode() : cleanCode(code);
    const peer = (this.peer = host ? new Peer(PRE + id, LOCAL()) : new Peer(LOCAL()));
    peer.on('open', () => { if (this.dead) return; if (host) this.on.code(id); else { this.attach(peer.connect(PRE + id, { reliable: true, serialization: 'json' })); this.wait = setTimeout(() => this.fail('Could not connect to the other player. A strict work or school network can block this. Try another network.'), 20000); } });
    peer.on('connection', (c) => { if (this.conn || this.dead) { c.on('open', () => { c.send({ k: 'full' }); setTimeout(() => c.close(), 500); }); return; } this.attach(c); });
    peer.on('disconnected', () => { if (!this.dead && !this.ready) setTimeout(() => { if (!this.dead && !this.ready && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 1500); });
    peer.on('error', (e) => { if (this.dead) return; if (host && e.type === 'unavailable-id' && tries < 4) { peer.destroy(); this.start(null, tries + 1); return; } if (this.ready) return; this.fail(MSG[e.type] || MSG.network); });
  }
  /** Look for a random opponent, starting from the first spot so that two people looking always meet. */
  async find(spot = 0) {
    let Peer; try { ({ Peer } = await import('peerjs')); } catch { return this.fail(MSG.network); }
    if (this.dead) return; const run = (this.run = (this.run || 0) + 1), mine = () => !this.dead && this.run === run;
    const again = (n, ms) => { if (!mine()) return; this.reset(); this.wait = setTimeout(() => this.find(n % SPOTS), ms); };
    const lost = (e) => { if (!mine() || this.ready) return; if (e.type === 'browser-incompatible') this.fail(MSG[e.type]); else if (++this.bad > 3) this.fail(MSG.network); else again(0, 1500 * 2 ** this.bad); };
    this.role = 'host'; this.bad = this.bad || 0; const peer = (this.peer = new Peer(SPOT + spot, LOCAL()));
    peer.on('open', () => { if (!mine()) return; this.bad = 0; if (spot) this.wait = setTimeout(() => { if (!this.conn) again(0, 0); }, 45000 + Math.random() * 30000); }); // look at the first spot again now and then
    peer.on('connection', (c) => { if (!mine() || this.conn) { c.on('open', () => { c.send({ k: 'full' }); setTimeout(() => c.close(), 500); }); return; } clearTimeout(this.wait); this.attach(c); this.wait = setTimeout(() => { if (!this.ready) again(0, 0); }, 9000); });
    peer.on('disconnected', () => { if (mine() && this.peer === peer && !this.ready) again(0, 1500); });
    peer.on('error', (e) => {
      if (!mine() || this.ready) return; if (e.type !== 'unavailable-id') return lost(e);
      // Cleared before destroying, or its goodbye would restart the search.
      this.peer = null; peer.destroy(); this.role = 'join'; const p = (this.peer = new Peer(LOCAL())); this.retry = () => again(spot + 1, 200 + Math.random() * 600);
      p.on('open', () => { if (!mine()) return; this.attach(p.connect(SPOT + spot, { reliable: true, serialization: 'json' })); this.wait = setTimeout(() => { if (!this.ready) this.retry(); }, 7000); });
      p.on('error', (x) => { if (!mine() || this.ready) return; x.type === 'peer-unavailable' ? again(spot, 300 + Math.random() * 1500) : lost(x); });
    });
  }
  /** Drop the current attempt but keep looking. */
  reset() { clearTimeout(this.wait); clearInterval(this.beat); this.ready = false; this.retry = null; this.run++; const p = this.peer; this.conn = this.peer = null; p?.destroy(); }
  attach(c) {
    this.conn = c;
    const go = () => { if (this.dead || this.conn !== c || this.ready) return; clearTimeout(this.wait); clearInterval(this.beat); this.ready = true; if (this.random) setTimeout(() => { if (this.conn === c) this.peer?.disconnect(); }, 1500); // free the spot for the next pair
      this.seen = performance.now(); this.on.open(); this.beat = setInterval(() => { this.send({ k: 'hb' }); if (performance.now() - this.seen > 12000) this.fail('Lost the connection to the other player.'); }, 1000); };
    // Strangers greet each other until both have answered, so nobody is left waiting on half a match.
    c.on('open', () => { if (!this.random) return go(); if (this.dead || this.conn !== c || this.ready) return; clearInterval(this.beat); const greet = () => this.send({ k: 'meet' }); this.beat = setInterval(greet, 300); greet(); });
    c.on('data', (m) => { if (this.conn !== c) return; this.seen = performance.now(); if (this.dead || !m || typeof m !== 'object' || m.k === 'hb') return; if (this.random && (m.k === 'meet' || m.k === 'met')) { if (m.k === 'meet') this.send({ k: 'met' }); return go(); } if (!this.ready && this.random && m.k === 'bye') return this.retry?.(); if (m.k === 'bye') return this.fail('The other player left the game.'); if (m.k === 'full') return this.retry ? this.retry() : this.fail('That game already has two players.'); this.on.message(m); });
    c.on('close', () => { if (this.conn !== c) return; if (this.ready) this.fail('The other player left the game.'); else if (this.retry) this.retry(); else { clearInterval(this.beat); this.conn = null; } });
    c.on('error', () => { if (!this.ready && this.role === 'host') this.conn = null; });
  }
  send(m) { if (this.conn?.open) this.conn.send(m); }
  fail(why) { if (this.dead) return; this.close(); this.on.fail(why); }
  close() { if (this.dead) return; this.send({ k: 'bye' }); this.dead = true; clearTimeout(this.wait); clearInterval(this.beat); const p = this.peer; setTimeout(() => p?.destroy(), 250); }
}
