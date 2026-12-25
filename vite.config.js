import { defineConfig } from 'vite';
// Two pages: the website at / and the game at /play/
export default defineConfig({ build: { rollupOptions: { input: { site: 'index.html', play: 'play/index.html' } }, chunkSizeWarningLimit: 900 } });
