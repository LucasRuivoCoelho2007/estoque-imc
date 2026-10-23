import 'dotenv/config'
import pg from 'pg'

const { Pool } = pg

export const pool = new Pool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || process.env.POSTGRES_PORT || 5432),
  database: process.env.DB_NAME || process.env.POSTGRES_DB || 'estoque',
  user: process.env.DB_USER || process.env.POSTGRES_USER || 'estoque_app',
  password: process.env.DB_PASSWORD || process.env.POSTGRES_PASSWORD,
  max: 10,
  idleTimeoutMillis: 30_000,
})
