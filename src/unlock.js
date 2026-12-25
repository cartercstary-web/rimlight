// Checks the code for the locked player. Only a slow one-way hash is stored, so the code cannot be read from here.
const SALT = 'f0d21e0a737bc61541bf927cce7455e3', HASH = 'b05eb52c147aa895a50684ac039ef862b8379c03043795072e7eb303025a2c93';
export async function checkCode(text) {
  const c = String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 12 || !crypto.subtle) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(c), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 250000, salt: Uint8Array.from(SALT.match(/../g), (h) => parseInt(h, 16)) }, key, 256);
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('') === HASH;
}
