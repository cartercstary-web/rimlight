// Checks player codes: 0 is wrong, 1 opens the locked player, 2 also brings every skin, every star and the billion coins. Only a slow one-way hash is stored, so the code cannot be read from here.
const SALT = 'daf387dd56d82a7f05aba504942ff258', HASH = 'c6a566db2c3c060c5449ec158fb25f66b970687d0c7913b5582aa97c8d7a7d12', BIG = 'f18038535c37ca6f5e634bb51b6631771ead077ee2a0b34c406ccbbfa60aabd2';
export async function checkCode(text) {
  const c = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 5 || !crypto.subtle) return 0;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(c), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 250000, salt: Uint8Array.from(SALT.match(/../g), (h) => parseInt(h, 16)) }, key, 256);
  const got = Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join(''); return got === BIG ? 2 : got === HASH ? 1 : 0;
}
