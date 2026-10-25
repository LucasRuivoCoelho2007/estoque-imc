import express from 'express'
import { pool } from '../db.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'

const router = express.Router()

router.get('/', requireAuth, requireAdmin, async (req, res, next) => {
  const requestedLimit = Number(req.query.limit || 100)
  const limit = Number.isSafeInteger(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 250) : 100
  try {
    const { rows } = await pool.query(
      `SELECT a.id, a.actor_id AS "actorId", u.name AS "actorName", a.action,
              a.target_type AS "targetType", a.target_id AS "targetId", a.details,
              a.occurred_at AS "occurredAt"
         FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
        ORDER BY a.occurred_at DESC LIMIT $1`,
      [limit],
    )
    res.json({ events: rows })
  } catch (error) {
    next(error)
  }
})

export default router
