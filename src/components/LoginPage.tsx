import { useState } from 'react'
import { Alert, Button, Form, Input, Typography } from 'antd'
import { api } from '../api'

const { Title } = Typography

type User = { id: string; name: string; email: string; role: string }

export function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(values: { email: string; password: string }) {
    setError('')
    setLoading(true)
    try {
      const result = await api<{ user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(values),
      })
      onLogin(result.user)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Não foi possível entrar.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{ maxWidth: 380, margin: '15vh auto', padding: 24 }}>
      <Title level={2}>Entrar</Title>
      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}
      <Form layout="vertical" onFinish={submit}>
        <Form.Item label="E-mail" name="email" rules={[{ required: true, type: 'email', message: 'Informe um e-mail válido.' }]}>
          <Input autoComplete="username" />
        </Form.Item>
        <Form.Item label="Senha" name="password" rules={[{ required: true, message: 'Informe sua senha.' }]}>
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Button htmlType="submit" type="primary" loading={loading} block>Entrar</Button>
      </Form>
    </main>
  )
}
