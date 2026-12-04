import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

import { linkedPackagePatterns } from './vitest.linkedPackages'
import { memoryCappedWorkers } from './vitest.workers'

const src = (path: string) => fileURLToPath(new URL(`./src/${path}`, import.meta.url))

export default defineConfig({
  // The playground's showcase tests import the package as the playground does — from source.
  resolve: {
    alias: [
      { find: /^thefactory-ui\/web\/icons$/, replacement: src('web/icons/index.ts') },
      { find: /^thefactory-ui\/web$/, replacement: src('web/index.ts') },
      { find: /^thefactory-ui\/headless$/, replacement: src('headless/index.ts') },
    ],
  },
  test: {
    maxWorkers: memoryCappedWorkers({ suiteMemoryMb: 3200, workerMemoryMb: 800 }),
    server: {
      deps: { external: linkedPackagePatterns(fileURLToPath(new URL('.', import.meta.url))) },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: [
            'src/**/*.test.ts',
            'src/**/*.test.tsx',
            'playground/**/*.test.ts',
            'playground/**/*.test.tsx',
          ],
          exclude: ['src/**/*.dom.test.ts', 'src/**/*.dom.test.tsx'],
        },
      },
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: ['src/**/*.dom.test.ts', 'src/**/*.dom.test.tsx'],
        },
      },
    ],
  },
})
