// Checks the code for the locked player. Only a slow one-way hash is stored, so the code cannot be read from here.
const SALT = '1a37a70e3ce4303d88e9033027402c1f', HASH = 'cf0cb389a9103edea3fdaf0d1477f6158fec79d321435f5c3c41fc0b80684fa6';
export async function checkCode(text) {
  const c = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 6 || !crypto.subtle) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(c), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 250000, salt: Uint8Array.from(SALT.match(/../g), (h) => parseInt(h, 16)) }, key, 256);
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('') === HASH;
}
