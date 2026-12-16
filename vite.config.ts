import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // scripts/prerender.mjs reads the manifest to preload each route's lazy chunk and CSS, then deletes it.
  build: { manifest: true },
});
