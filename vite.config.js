import { defineConfig } from 'vite';
// While developing, accounts work too, but are kept in memory and forgotten when the server stops.
const accounts = { name: 'dev-accounts', apply: 'serve', async configureServer(s) { const { memory } = await import('./server/store.js'), { handle } = await import('./server/http.js'), store = memory(); s.middlewares.use('/api/account', (req, res) => handle(req, res, store)); } };
// Two pages: the website at / and the game at /play/
export default defineConfig({ plugins: [accounts], build: { rollupOptions: { input: { site: 'index.html', play: 'play/index.html' } }, chunkSizeWarningLimit: 900 } });
