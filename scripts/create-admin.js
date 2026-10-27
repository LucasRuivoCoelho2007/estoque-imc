import 'dotenv/config'
import readline from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import bcrypt from 'bcryptjs'
import { pool } from '../server/db.js'

const autoMode = process.argv.includes('--auto')

function requireFromEnv(label, value) {
  const normalized = (value ?? '').trim()
  if (!normalized) {
    throw new Error(`${label} não informado${autoMode ? ' nas variáveis de ambiente' : ''}.`)
  }
  return normalized
}

async function askHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    const fallback = readline.createInterface({ input: stdin, output: stdout })
    const value = await fallback.question(`${prompt} (a entrada ficará visível neste terminal): `)
    fallback.close()
    return value
  }

  stdout.write(prompt)
  stdin.setRawMode(true)
  stdin.resume()
  return new Promise((resolve, reject) => {
    let value = ''
    const onData = (chunk) => {
      const input = chunk.toString()
      if (input === '\u0003') {
        stdin.off('data', onData)
        stdin.setRawMode(false)
        stdin.pause()
        stdout.write('\n')
        reject(new Error('Operação cancelada.'))
      } else if (input === '\r' || input === '\n') {
        stdin.off('data', onData)
        stdin.setRawMode(false)
        stdin.pause()
        stdout.write('\n')
        resolve(value)
      } else if (input === '\u0008' || input === '\u007f') {
        value = value.slice(0, -1)
      } else if (!input.startsWith('\u001b')) {
        value += input
      }
    }
    stdin.on('data', onData)
  })
}

const prompts = readline.createInterface({ input: stdin, output: stdout })
try {
  const { rows } = await pool.query("SELECT count(*)::int AS count FROM users WHERE role = 'admin' AND active = true")
  if (rows[0].count > 0) throw new Error('Já existe um administrador ativo. Cadastre novos usuários pela tela Administração > Usuários.')

  const name = autoMode
    ? requireFromEnv('Nome do administrador', process.env.ADMIN_NAME)
    : (await prompts.question('Nome do administrador: ')).trim()

  const email = autoMode
    ? requireFromEnv('E-mail do administrador', process.env.ADMIN_EMAIL).toLowerCase()
    : (await prompts.question('E-mail: ')).trim().toLowerCase()

  if (!name || name.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new Error('Nome ou e-mail inválido.')
  }

  const password = autoMode
    ? requireFromEnv('Senha do administrador', process.env.ADMIN_PASSWORD)
    : await askHidden('Senha (mínimo 8 caracteres): ')

  if (!autoMode) {
    const confirmation = await askHidden('Repita a senha: ')
    if (password !== confirmation) throw new Error('As senhas não coincidem.')
  }

  if (password.length < 8 || password.length > 200) throw new Error('A senha deve ter entre 8 e 200 caracteres.')

  const passwordHash = await bcrypt.hash(password, 12)
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const created = await client.query(
      `INSERT INTO users(name, email, role, password_hash)
       VALUES ($1, $2, 'admin', $3) RETURNING id`,
      [name, email, passwordHash],
    )
    await client.query(
      `INSERT INTO audit_logs(actor_id, action, target_type, target_id, details)
       VALUES (NULL, 'bootstrap.admin.create', 'user', $1, jsonb_build_object('email', $2::text))`,
      [String(created.rows[0].id), email],
    )
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  console.log('Administrador criado. Faça login na aplicação com o e-mail e a senha cadastrados.')
} catch (error) {
  prompts.close()
  console.error(error.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
