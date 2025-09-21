import 'dotenv/config'
import type { Config } from 'drizzle-kit'

// Drizzle CLI config for migrations (MySQL)

if (!process.env.MYSQL_URL) {
  console.warn('[drizzle.config] MYSQL_URL is not set. CLI commands may fail.')
}

export default {
  schema: './src/schema.ts',
  out: './drizzle',
  strict: true,
  dialect: 'mysql',
  dbCredentials: {
    url: process.env.MYSQL_URL || '',
  },
} satisfies Config

