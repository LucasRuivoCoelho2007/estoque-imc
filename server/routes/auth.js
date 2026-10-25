import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import express from 'express'
import rateLimit from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import { pool } from '../db.js'
import { writeAudit } from '../helpers/audit.js'
import {
  cookieName,
  jwtSecret,
  requireAuth,
  sessionCookieOptions,
  sessionDurationSeconds,
} from '../middleware/auth.js'

const router = express.Router()
const jwtOptions = { issuer: 'estoque-imc', audience: 'estoque-imc-web' }

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' },
})

router.post('/login', loginLimiter, async (req, res, next) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''

  if (!email || !password || email.length > 254 || password.length > 200) {
    return res.status(400).json({ message: 'Informe e-mail e senha.' })
  }

  try {
    const { rows } = await pool.query(
      `SELECT id, name, email, password_hash, role, active FROM users WHERE lower(email) = $1`,
      [email],
    )
    const user = rows[0]
    const passwordMatches = user ? await bcrypt.compare(password, user.password_hash) : false

    if (!user || !user.active || !passwordMatches) {
      return res.status(401).json({ message: 'E-mail ou senha inválidos.' })
    }

    const tokenId = randomUUID()
    const expiresAt = new Date(Date.now() + sessionDurationSeconds * 1000)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        'INSERT INTO auth_sessions(token_id, user_id, expires_at) VALUES ($1, $2, $3)',
        [tokenId, user.id, expiresAt],
      )
      await writeAudit(client, user.id, 'auth.login', 'user', user.id)
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }

    const token = jwt.sign({ jti: tokenId }, jwtSecret, {
      subject: String(user.id),
      expiresIn: sessionDurationSeconds,
      ...jwtOptions,
    })
    res.cookie(cookieName, token, { ...sessionCookieOptions, maxAge: sessionDurationSeconds * 1000 })
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } })
  } catch (error) {
    next(error)
  }
})

router.post('/logout', async (req, res, next) => {
  const token = req.cookies[cookieName]
  res.clearCookie(cookieName, sessionCookieOptions)
  if (!token) return res.status(204).end()

  try {
    let payload
    try {
      payload = jwt.verify(token, jwtSecret, jwtOptions)
    } catch {
      return res.status(204).end()
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const { rows } = await client.query(
        `UPDATE auth_sessions SET revoked_at = now()
          WHERE token_id = $1 AND user_id = $2 AND revoked_at IS NULL
          RETURNING user_id`,
        [payload.jti, payload.sub],
      )
      if (rows[0]) await writeAudit(client, rows[0].user_id, 'auth.logout', 'user', rows[0].user_id)
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
    res.status(204).end()
  } catch (error) {
    next(error)
  }
})

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user })
})

export default router
