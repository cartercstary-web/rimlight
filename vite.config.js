import { defineConfig } from 'vite';
import fs from 'node:fs';
// While developing, accounts work too. They are practice accounts, kept only in a file on this computer that is never published.
const accounts = { name: 'dev-accounts', apply: 'serve', async configureServer(s) { const { memory } = await import('./server/store.js'), { handle } = await import('./server/http.js'), file = '.claude/practice-accounts.json', store = memory({ load: () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; } }, save: (all) => { fs.mkdirSync('.claude', { recursive: true }); fs.writeFileSync(file, JSON.stringify(all), { mode: 0o600 }); } }); s.middlewares.use('/api/account', (req, res) => handle(req, res, store)); } };
// Hockey uses basketball's page, with only the sport's own words changed.
const WORDS = [['<body>', '<body class="ice" data-sport="hockey">'], ['3-on-3 basketball</title>', '3-on-3 hockey</title>'], ['A 3-on-3 basketball game', 'A 3-on-3 hockey game'], ['>3s contest<', '>Shootout<'], ['Quarter length', 'Period length'], ['>Q1<', '>P1<'], ['>Crossover<', '>Deke<']];
const sports = { name: 'sports', transformIndexHtml: { order: 'pre', handler(html, ctx) { if (!/hockey\/index\.html$/.test(ctx.filename)) return html; let page = fs.readFileSync('play/index.html', 'utf8'); for (const [a, b] of WORDS) { if (page.split(a).length !== 2) throw new Error(`The hockey page expected one "${a}" in play/index.html`); page = page.replace(a, b); } return page; } } };
// Three pages: the website at /, basketball at /play/ and hockey at /hockey/
export default defineConfig({ plugins: [accounts, sports], build: { rollupOptions: { input: { site: 'index.html', play: 'play/index.html', hockey: 'hockey/index.html' } }, chunkSizeWarningLimit: 900 } });
