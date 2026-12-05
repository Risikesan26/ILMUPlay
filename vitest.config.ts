import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

export default defineConfig({
  test: {
    // default: node environment (existing suites)
    environment: 'node',
    // spriteLifecycle suite needs a DOM with a stubbed canvas for real Phaser
    projects: [
      {
        test: {
          name: 'node-suites',
          include: [
            'tests/engine.test.ts',
            'tests/flightHandling.test.ts',
            'tests/runtime.test.ts',
            'tests/validation.test.ts',
            'tests/storage.test.ts',
            'tests/integrations.test.ts',
            'tests/qaRegression.test.ts',
            'tests/staleValidation.test.ts',
            'tests/astRestoration.test.ts',
            'tests/m4Discovery.test.ts',
            'tests/finalAuditRegression.test.ts',
          ],
          environment: 'node',
        },
      },
      {
        test: {
          name: 'phaser-suites',
          include: ['tests/spriteLifecycle.test.ts'],
          environment: 'jsdom',
          setupFiles: ['./vitest.setup.ts'],
        },
        resolve: {
          alias: {
            // the node build of Phaser require()s an optional debug package;
            // the browser bundle keeps WebGL lazy so it boots under jsdom
            phaser: resolve(__dirname, 'node_modules/phaser/dist/phaser.min.js'),
          },
        },
      },
    ],
  },
});
