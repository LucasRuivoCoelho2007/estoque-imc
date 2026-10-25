import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import auditRouter from './routes/audit.js'
import authRouter from './routes/auth.js'
import usersRouter from './routes/users.js'

export function createApp() {
  const app = express()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(express.json({ limit: '20kb' }))
  app.use(cookieParser())

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  app.use('/api/auth', authRouter)
  app.use('/api/users', usersRouter)
  app.use('/api/audit', auditRouter)

  app.use('/api', (_req, res) => res.status(404).json({ message: 'Rota não encontrada.' }))

  app.use((error, _req, res, _next) => {
    if (error.code === '23505') return res.status(409).json({ message: 'Já existe um usuário com esse e-mail.' })
    if (error.code === '23503') return res.status(400).json({ message: 'O setor informado não existe.' })
    console.error('Erro na API:', error.message)
    res.status(500).json({ message: 'Erro interno. Consulte o log da API.' })
  })

  return app
}
