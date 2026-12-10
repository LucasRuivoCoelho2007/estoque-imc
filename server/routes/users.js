import bcrypt from 'bcryptjs'
import express from 'express'
import { pool } from '../db.js'
import { writeAudit } from '../helpers/audit.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'

const router = express.Router()

const publicUserSelect = `
  id, name, email, role, active, department_id AS "departmentId",
  created_at AS "createdAt", updated_at AS "updatedAt"
`

function safeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    active: row.active,
    departmentId: row.departmentId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

router.get('/', requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`SELECT ${publicUserSelect} FROM users WHERE removed_at IS NULL ORDER BY name, id`)
    res.json({ users: rows.map(safeUser) })
  } catch (error) {
    next(error)
  }
})

router.post('/', requireAuth, requireAdmin, async (req, res, next) => {
  const { name, email, role, password, departmentId = null } = req.body ?? {}
  const normalizedName = typeof name === 'string' ? name.trim() : ''
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
  const allowedRoles = ['admin', 'stock_manager', 'requester']
  if (!normalizedName || normalizedName.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
    return res.status(400).json({ message: 'Nome ou e-mail inválido.' })
  }
  if (!allowedRoles.includes(role)) return res.status(400).json({ message: 'Perfil inválido.' })
  if (typeof password !== 'string' || password.length < 8 || password.length > 200) {
    return res.status(400).json({ message: 'A senha deve ter entre 8 e 200 caracteres.' })
  }
  if (departmentId !== null && (!Number.isSafeInteger(Number(departmentId)) || Number(departmentId) <= 0)) {
    return res.status(400).json({ message: 'Setor inválido.' })
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const { rows } = await client.query(
        `INSERT INTO users(name, email, role, password_hash, department_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ${publicUserSelect}`,
        [normalizedName, normalizedEmail, role, passwordHash, departmentId],
      )
      await writeAudit(client, req.user.id, 'users.create', 'user', rows[0].id, { email: normalizedEmail, role })
      await client.query('COMMIT')
      res.status(201).json({ user: safeUser(rows[0]) })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    next(error)
  }
})

router.patch('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  const targetId = Number(req.params.id)
  if (!Number.isSafeInteger(targetId) || targetId <= 0) return res.status(400).json({ message: 'ID inválido.' })

  const body = req.body ?? {}
  const allowedRoles = ['admin', 'stock_manager', 'requester']
  if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 160)) {
    return res.status(400).json({ message: 'Nome inválido.' })
  }
  if (body.email !== undefined && (typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) || body.email.trim().length > 254)) {
    return res.status(400).json({ message: 'E-mail inválido.' })
  }
  if (body.role !== undefined && !allowedRoles.includes(body.role)) return res.status(400).json({ message: 'Perfil inválido.' })
  if (body.active !== undefined && typeof body.active !== 'boolean') return res.status(400).json({ message: 'Status inválido.' })
  if (body.departmentId !== undefined && body.departmentId !== null && (!Number.isSafeInteger(Number(body.departmentId)) || Number(body.departmentId) <= 0)) {
    return res.status(400).json({ message: 'Setor inválido.' })
  }
  if (body.password !== undefined && (typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 200)) {
    return res.status(400).json({ message: 'A senha deve ter entre 8 e 200 caracteres.' })
  }
  if (Number(req.user.id) === targetId && (body.role !== undefined || body.active === false)) {
    return res.status(400).json({ message: 'Não é permitido alterar o próprio perfil ou desativar a própria conta.' })
  }

  try {
    const passwordHash = body.password === undefined ? undefined : await bcrypt.hash(body.password, 12)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query('SELECT pg_advisory_xact_lock(947231)')
      const current = await client.query(`SELECT ${publicUserSelect} FROM users WHERE id = $1 AND removed_at IS NULL FOR UPDATE`, [targetId])
      if (!current.rows[0]) {
        await client.query('ROLLBACK')
        return res.status(404).json({ message: 'Usuário não encontrado.' })
      }

      const oldUser = current.rows[0]
      const newRole = body.role ?? oldUser.role
      const newActive = body.active ?? oldUser.active
      if (oldUser.role === 'admin' && oldUser.active && (newRole !== 'admin' || !newActive)) {
        const { rows } = await client.query("SELECT count(*)::int AS count FROM users WHERE role = 'admin' AND active = true")
        if (rows[0].count <= 1) {
          await client.query('ROLLBACK')
          return res.status(400).json({ message: 'O sistema precisa manter pelo menos um administrador ativo.' })
        }
      }

      const updated = await client.query(
        `UPDATE users SET
           name = COALESCE($2, name), email = COALESCE($3, email), role = $4,
           active = $5, department_id = CASE WHEN $6 THEN $7 ELSE department_id END,
           password_hash = COALESCE($8, password_hash), updated_at = now()
         WHERE id = $1
         RETURNING ${publicUserSelect}`,
        [targetId, body.name?.trim() ?? null, body.email?.trim().toLowerCase() ?? null, newRole,
          newActive, body.departmentId !== undefined, body.departmentId == null ? null : Number(body.departmentId), passwordHash ?? null],
      )
      const changed = Object.keys(body).filter((key) => key !== 'password')
      await writeAudit(client, req.user.id, 'users.update', 'user', targetId, { fields: changed })
      if (body.password !== undefined) await writeAudit(client, req.user.id, 'users.password_reset', 'user', targetId)
      await client.query('COMMIT')

      if (!updated.rows[0].active) {
        await pool.query('UPDATE auth_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [targetId])
      }
      res.json({ user: safeUser(updated.rows[0]) })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    next(error)
  }
})

router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  const targetId = Number(req.params.id)
  if (!Number.isSafeInteger(targetId) || targetId <= 0) return res.status(400).json({ message: 'ID inválido.' })
  if (Number(req.user.id) === targetId) return res.status(400).json({ message: 'Não é permitido remover a própria conta.' })

  try {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query('SELECT pg_advisory_xact_lock(947231)')
      const { rows } = await client.query(
        'SELECT id, name, role, active FROM users WHERE id = $1 AND removed_at IS NULL FOR UPDATE',
        [targetId],
      )
      const user = rows[0]
      if (!user) {
        await client.query('ROLLBACK')
        return res.status(404).json({ message: 'Usuário não encontrado.' })
      }

      if (user.role === 'admin' && user.active) {
        const { rows: admins } = await client.query("SELECT count(*)::int AS count FROM users WHERE role = 'admin' AND active = true AND removed_at IS NULL")
        if (admins[0].count <= 1) {
          await client.query('ROLLBACK')
          return res.status(400).json({ message: 'O sistema precisa manter pelo menos um administrador ativo.' })
        }
      }

      await client.query('UPDATE users SET active = false, removed_at = now(), updated_at = now() WHERE id = $1', [targetId])
      await client.query('UPDATE auth_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [targetId])
      await writeAudit(client, req.user.id, 'users.remove', 'user', targetId, { name: user.name })
      await client.query('COMMIT')
      res.status(204).end()
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    next(error)
  }
})

export default router
