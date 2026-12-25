import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['web/src/**/*.test.ts', 'shared/**/*.test.ts', 'functions/**/*.test.ts', 'scripts/**/*.test.ts'],
    environment: 'node',
  },
})
