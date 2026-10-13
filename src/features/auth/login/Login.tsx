import { Button, Card, Input, Typography } from 'antd'
import {
  ArrowRightOutlined,
  LockOutlined,
  MailOutlined,
} from '@ant-design/icons'

import './Login.css'

const { Title, Text } = Typography

export default function Login() {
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

          <form className="login-form">
            <div className="login-field">
              <Text strong>
                E-mail
              </Text>

              <Input
                size="large"
                prefix={<MailOutlined />}
                placeholder="seu@email.com"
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
              />
            </div>

            <Button
              htmlType="submit"
              type="primary"
              size="large"
              block
              icon={<ArrowRightOutlined />}
              iconPosition="end"
            >
              Entrar
            </Button>
          </form>

          <div className="login-divider">
            <span>ou</span>
          </div>

          <div className="login-register">
            <Text>
              Não possui uma conta?
            </Text>

            <a href="#">
              Criar uma conta
            </a>
          </div>
        </Card>
      </section>
    </main>
  )
}