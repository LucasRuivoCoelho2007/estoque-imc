import 'dotenv/config'
import { createApp } from './app.js'
import { pool } from './db.js'

const port = Number(process.env.API_PORT || 3001)
const jwtSecret = process.env.JWT_SECRET

if (!jwtSecret || jwtSecret.length < 32 || jwtSecret.startsWith('replace-with-')) {
  console.error('Configure JWT_SECRET com pelo menos 32 caracteres no arquivo .env.')
  process.exit(1)
}

const app = createApp()
const server = app.listen(port, '127.0.0.1', () => {
  console.log(`API disponível em http://127.0.0.1:${port}`)
})

async function shutdown() {
  server.close(async () => {
    await pool.end()
    process.exit(0)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
