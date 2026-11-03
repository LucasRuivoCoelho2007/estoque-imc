import jwt from 'jsonwebtoken'
import { pool } from '../db.js'

export const cookieName = 'estoque_session'
export const sessionDurationSeconds = 8 * 60 * 60
export const jwtSecret = process.env.JWT_SECRET

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
}

const jwtOptions = { issuer: 'estoque-imc', audience: 'estoque-imc-web' }

export const rolePermissions = {
  admin: ['dashboard', 'estoque', 'produtos', 'entradas', 'alertas', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'pendentes', 'entregas', 'historico', 'relatorios', 'administracao', 'usuarios', 'setores'],
  stock_manager: ['dashboard', 'estoque', 'produtos', 'entradas', 'alertas', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'pendentes', 'entregas', 'historico', 'relatorios'],
  requester: ['dashboard', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'historico'],
}

export function requireRole(allowedRoles) {
  const allowedSet = new Set(allowedRoles)

  return (req, res, next) => {
    if (!req.user || !allowedSet.has(req.user.role)) {
      return res.status(403).json({ message: 'Você não tem permissão para acessar este recurso.' })
    }

    next()
  }
}

export function requireAdminOrStockManager(req, res, next) {
  if (!req.user || !(req.user.role === 'admin' || req.user.role === 'stock_manager')) {
    return res.status(403).json({ message: 'Este recurso é reservado para administração ou almoxarifado.' })
  }
  next()
}

export function requireAuth(req, res, next) {
  const token = req.cookies[cookieName]
  if (!token) return res.status(401).json({ message: 'Autenticação necessária.' })

  let payload
  try {
    payload = jwt.verify(token, jwtSecret, jwtOptions)
  } catch {
    res.clearCookie(cookieName, sessionCookieOptions)
    return res.status(401).json({ message: 'Sessão inválida ou expirada.' })
  }

  pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.active
       FROM auth_sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_id = $1 AND s.user_id = $2
        AND s.revoked_at IS NULL AND s.expires_at > now() AND u.active = true`,
    [payload.jti, payload.sub],
  ).then(({ rows }) => {
    if (!rows[0]) {
      res.clearCookie(cookieName, sessionCookieOptions)
      return res.status(401).json({ message: 'Sessão encerrada ou usuário inativo.' })
    }
    req.user = rows[0]
    next()
  }).catch(next)
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Apenas administradores podem gerenciar usuários.' })
  }
  next()
}
