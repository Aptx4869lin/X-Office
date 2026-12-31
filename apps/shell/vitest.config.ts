import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['../../packages/ai-provider/tests/builtin-ai-on.setup.ts'],
    testTimeout: 20000,
  },
})
