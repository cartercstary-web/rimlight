// Browser-to-browser connection. PeerJS's free public service only introduces the two players; the game then runs directly between them.
const PRE = 'rimlight-v1-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
const makeCode = () => Array.from(crypto.getRandomValues(new Uint32Array(5)), (n) => ABC[n % ABC.length]).join('');
const MSG = { 'peer-unavailable': 'No game found with that code. Check it, or ask for a new link.', 'browser-incompatible': 'This browser cannot play online. Try the latest Chrome, Edge, Firefox or Safari.', network: 'Could not reach the matchmaking service. Check your internet and try again.' };

export class Link {
  /** on: { code, open, message, fail } */
  constructor(role, on) { this.role = role; this.on = on; this.conn = null; this.dead = false; this.seen = 0; }
  async start(code, tries = 0) {
    let Peer; try { ({ Peer } = await import('peerjs')); } catch { return this.fail(MSG.network); }
    if (this.dead) return; const host = this.role === 'host', id = host ? makeCode() : cleanCode(code);
    const peer = (this.peer = host ? new Peer(PRE + id) : new Peer());
    peer.on('open', () => { if (this.dead) return; if (host) this.on.code(id); else { this.attach(peer.connect(PRE + id, { reliable: true, serialization: 'json' })); this.wait = setTimeout(() => this.fail('Could not connect to the other player. A strict work or school network can block this. Try another network.'), 20000); } });
    peer.on('connection', (c) => { if (this.conn || this.dead) { c.on('open', () => { c.send({ k: 'full' }); setTimeout(() => c.close(), 500); }); return; } this.attach(c); });
    peer.on('disconnected', () => { if (!this.dead && !this.ready) setTimeout(() => { if (!this.dead && !this.ready && peer.disconnected && !peer.destroyed) peer.reconnect(); }, 1500); });
    peer.on('error', (e) => { if (this.dead) return; if (host && e.type === 'unavailable-id' && tries < 4) { peer.destroy(); this.start(null, tries + 1); return; } if (this.ready) return; this.fail(MSG[e.type] || MSG.network); });
  }
  attach(c) {
    this.conn = c;
    c.on('open', () => { if (this.dead) return; clearTimeout(this.wait); this.ready = true; this.seen = performance.now(); this.on.open(); this.beat = setInterval(() => { this.send({ k: 'hb' }); if (performance.now() - this.seen > 12000) this.fail('Lost the connection to the other player.'); }, 1000); });
    c.on('data', (m) => { this.seen = performance.now(); if (this.dead || !m || typeof m !== 'object' || m.k === 'hb') return; if (m.k === 'bye') return this.fail('The other player left the game.'); if (m.k === 'full') return this.fail('That game already has two players.'); this.on.message(m); });
    c.on('close', () => { if (this.ready) this.fail('The other player left the game.'); else this.conn = null; });
    c.on('error', () => { if (!this.ready && this.role === 'host') this.conn = null; });
  }
  send(m) { if (this.conn?.open) this.conn.send(m); }
  fail(why) { if (this.dead) return; this.close(); this.on.fail(why); }
  close() { if (this.dead) return; this.send({ k: 'bye' }); this.dead = true; clearTimeout(this.wait); clearInterval(this.beat); const p = this.peer; setTimeout(() => p?.destroy(), 250); }
}
