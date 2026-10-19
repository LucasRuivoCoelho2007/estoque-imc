import 'dotenv/config'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const { Pool } = pg
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pool = new Pool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || process.env.POSTGRES_PORT || 5432),
  database: process.env.DB_NAME || process.env.POSTGRES_DB || 'estoque',
  user: process.env.DB_USER || process.env.POSTGRES_USER || 'estoque_app',
  password: process.env.DB_PASSWORD || process.env.POSTGRES_PASSWORD,
})

try {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `)

  const directory = path.join(root, 'db', 'migrations')
  const files = (await readdir(directory)).filter((name) => /^\d+_.+\.sql$/.test(name)).sort()

  for (const filename of files) {
    const { rowCount } = await pool.query('SELECT 1 FROM schema_migrations WHERE filename = $1', [filename])
    if (rowCount) continue

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(await readFile(path.join(directory, filename), 'utf8'))
      await client.query('INSERT INTO schema_migrations(filename) VALUES ($1)', [filename])
      await client.query('COMMIT')
      console.log(`Migração aplicada: ${filename}`)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }
} catch (error) {
  console.error('Falha ao aplicar migrações:', error.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
