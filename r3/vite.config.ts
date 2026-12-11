import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// R3: R2 plus calculated insights, faster logging, readability and consistency fixes.
// The live site still builds from the repo root; run this one with npm run dev.
export default defineConfig({
  plugins: [react()],
  server: { port: 5176 },
});
