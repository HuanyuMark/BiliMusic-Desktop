import {defineConfig} from 'vitest/config'

const shared = {
  environment: 'node',
  pool: 'forks',
  isolate: true,
  testTimeout: 60_000,
  hookTimeout: 60_000,
  restoreMocks: true,
  setupFiles: ['tests/setup.mjs']
}

export default defineConfig({
  test: {
    ...shared,
    include: ['tests/**/*.test.mjs']
  }
})
