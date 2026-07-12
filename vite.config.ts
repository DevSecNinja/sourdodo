/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Single Vite config for the SPA build plus the Vitest unit-test runner.
// The correctness-critical pure modules live in src/core/__tests__.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    // Keep the initial bundle lean (Constitution Principle I).
    target: 'es2022',
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['src/core/__tests__/**/*.test.ts'],
  },
});
