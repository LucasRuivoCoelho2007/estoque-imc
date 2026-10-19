import { useState, type FormEvent } from 'react'
import { Alert, Button, Card, Input, Typography } from 'antd'
import {
  ArrowRightOutlined,
  LockOutlined,
  MailOutlined,
} from '@ant-design/icons'

import './Login.css'
import { api } from '../../../api'

const { Title, Text } = Typography

type AuthUser = { id: string; name: string; email: string; role: string }

export default function Login({ onLogin }: { onLogin: (user: AuthUser) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const result = await api<{ user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      onLogin(result.user)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Não foi possível entrar.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      {/* Lado institucional */}
      <section className="login-brand">
        <div className="login-brand-content">
          <div className="login-logo">
            <div className="login-logo-mark">
              E
            </div>

            <span>Sistema de Estoque</span>
          </div>

          <div className="login-brand-text">
            <span className="login-eyebrow">
              CONTROLE • ORGANIZAÇÃO • EFICIÊNCIA
            </span>

            <Title className="login-brand-title">
              Controle seu estoque
              <br />
              de forma simples.
            </Title>

            <Text className="login-brand-description">
              Tenha uma visão completa dos seus produtos,
              movimentações e operações em um só lugar.
            </Text>
          </div>

          <div className="login-accent">
            <span />
            <span />
            <span />
          </div>
        </div>
      </section>

      {/* Área do formulário */}
      <section className="login-content">
        <Card
          className="login-card"
          bordered={false}
        >
          <div className="login-header">
            <div className="login-icon">
              <LockOutlined />
            </div>

            <Title level={2}>
              Bem-vindo de volta
            </Title>

            <Text className="login-subtitle">
              Entre com suas credenciais para acessar o sistema.
            </Text>
          </div>

          {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 20 }} />}
          <form className="login-form" onSubmit={submit}>
            <div className="login-field">
              <Text strong>
                E-mail
              </Text>

              <Input
                size="large"
                prefix={<MailOutlined />}
                placeholder="seu@email.com"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="login-field">
              <div className="login-password-label">
                <Text strong>
                  Senha
                </Text>

                <a href="#">
                  Esqueceu a senha?
                </a>
              </div>

              <Input.Password
                size="large"
                prefix={<LockOutlined />}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>

            <Button
              htmlType="submit"
              type="primary"
              size="large"
              block
              loading={loading}
              icon={<ArrowRightOutlined />}
              iconPosition="end"
            >
              Entrar
            </Button>
          </form>

          <div className="login-register">
            <Text>
              O cadastro de contas é feito pelo administrador.
            </Text>
          </div>
        </Card>
      </section>
    </main>
  )
}
