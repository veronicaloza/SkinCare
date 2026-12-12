import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// R3: R2 plus calculated insights, faster logging, readability and consistency fixes.
// This is the version the live site builds. Production is served from
// https://veronicaloza.github.io/SkinCare/, so assets need that prefix.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/SkinCare/' : '/',
  plugins: [react()],
  server: { port: 5176 },
}));
