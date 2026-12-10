import { useEffect, useState } from 'react'
import { ConfigProvider, Spin } from 'antd'
import ptBR from 'antd/locale/pt_BR'
import { api } from './api'
import { AppLayout } from './components/AppLayout/AppLayout'
import Login from './features/auth/login/Login'
import { antdTheme } from './theme/antdTheme'

export type AuthUser = { id: string; name: string; email: string; role: string }

function App() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ user: AuthUser }>('/auth/me')
      .then((result) => setUser(result.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } catch {
      // Limpa a interface mesmo se a API estiver indisponível.
    }
    setUser(null)
  }

  function handleLogin(authenticatedUser: AuthUser) {
    if (authenticatedUser.role === 'admin') {
      window.history.replaceState({}, '', '/')
    }
    setUser(authenticatedUser)
  }

  return (
    <ConfigProvider locale={ptBR} theme={antdTheme}>
      {loading ? <Spin fullscreen /> : user
        ? <AppLayout user={user} onLogout={() => void logout()} />
        : <Login onLogin={handleLogin} />}
    </ConfigProvider>
  )
}

export default App
