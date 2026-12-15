import { defineConfig } from 'drizzle-kit'

// Only used to generate migrations from the schema: `npm run db:generate`.
export default defineConfig({ dialect: 'postgresql', schema: './src/schema.ts', out: './drizzle' })
