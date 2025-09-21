import 'dotenv/config'
import mysql from 'mysql2/promise'
import { drizzle } from 'drizzle-orm/mysql2'

if (!process.env.MYSQL_URL) {
  console.error('[auth-service] Missing MYSQL_URL in environment')
  process.exit(1)
}

// Use a pool for concurrency
const pool = mysql.createPool({
  uri: process.env.MYSQL_URL,
  connectionLimit: 10,
  // Optional defaults
  charset: 'utf8mb4',
  supportBigNumbers: true,
  dateStrings: true,
})

export const db = drizzle(pool)

