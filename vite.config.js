import { defineConfig } from 'vite';
import fs from 'node:fs';
// While developing, accounts work too. They are practice accounts, kept only in a file on this computer that is never published.
const accounts = { name: 'dev-accounts', apply: 'serve', async configureServer(s) { const { memory } = await import('./server/store.js'), { handle } = await import('./server/http.js'), file = '.claude/practice-accounts.json', store = memory({ load: () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; } }, save: (all) => { fs.mkdirSync('.claude', { recursive: true }); fs.writeFileSync(file, JSON.stringify(all), { mode: 0o600 }); } }); s.middlewares.use('/api/account', (req, res) => handle(req, res, store)); } };
// Three pages: the website at /, basketball at /play/ and hockey at /hockey/
export default defineConfig({ plugins: [accounts], build: { rollupOptions: { input: { site: 'index.html', play: 'play/index.html', hockey: 'hockey/index.html' } }, chunkSizeWarningLimit: 900 } });
