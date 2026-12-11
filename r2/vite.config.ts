import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// R2: working copy of the Clearday app for the next round of edits.
// The live site still builds from the repo root; run this one with npm run dev.
export default defineConfig({
  plugins: [react()],
  server: { port: 5175 },
});
