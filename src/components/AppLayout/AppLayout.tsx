import { useEffect, useState } from 'react'
import { Layout } from 'antd'
import { Header } from '../Header/Header'
import { Sidebar } from '../Sidebar/Sidebar'
import { UsersPage } from '../UsersPage'
import { colors } from '../../theme/colors'
import type { AuthUser } from '../../App'
import './AppLayout.css'

const { Content } = Layout

const pagePaths: Record<string, string> = {
  dashboard: '/',
  estoque: '/estoque',
  produtos: '/produtos',
  entradas: '/entradas',
  alertas: '/alertas',
  requisicoes: '/requisicoes',
  'nova-requisicao': '/nova-requisicao',
  'minhas-requisicoes': '/minhas-requisicoes',
  pendentes: '/pendentes',
  entregas: '/entregas',
  historico: '/historico',
  relatorios: '/relatorios',
  administracao: '/administracao',
  usuarios: '/usuarios',
  setores: '/setores',
}

const rolePagePermissions: Record<string, string[]> = {
  admin: Object.keys(pagePaths),
  stock_manager: ['dashboard', 'estoque', 'produtos', 'entradas', 'alertas', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'pendentes', 'entregas', 'historico', 'relatorios'],
  requester: ['dashboard', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'historico'],
}

function canAccessPage(role: string, page: string) {
  const allowedPages = rolePagePermissions[role] ?? rolePagePermissions.requester
  return allowedPages.includes(page)
}

function resolvePage(pathname: string, role: string) {
  const page = Object.keys(pagePaths).find((key) => pagePaths[key] === pathname)
  if (!page) return 'dashboard'
  return canAccessPage(role, page) ? page : 'dashboard'
}

export function AppLayout({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const [selectedPage, setSelectedPage] = useState(() => resolvePage(window.location.pathname, user.role))

  useEffect(() => {
    function syncPageFromLocation() {
      const page = resolvePage(window.location.pathname, user.role)
      setSelectedPage(page)
      if (window.location.pathname !== pagePaths[page]) {
        window.history.replaceState({}, '', pagePaths[page])
      }
    }

    window.addEventListener('popstate', syncPageFromLocation)
    syncPageFromLocation()
    return () => window.removeEventListener('popstate', syncPageFromLocation)
  }, [user.role])

  function navigateToPage(page: string) {
    if (!canAccessPage(user.role, page)) {
      setSelectedPage('dashboard')
      window.history.pushState({}, '', pagePaths.dashboard)
      return
    }

    const path = pagePaths[page]
    if (!path) return
    window.history.pushState({}, '', path)
    setSelectedPage(page)
  }

  return (
    <Layout className="app-shell">
      <Header user={user} onLogout={onLogout} />

      <Layout>
        <Sidebar role={user.role} selectedKey={selectedPage} onSelect={setSelectedPage} />

        <Content
          className="app-shell__content"
          style={{
            backgroundColor: colors.background,
          }}
        >
          {selectedPage === 'usuarios' && user.role === 'admin'
            ? <UsersPage currentUserId={user.id} />
            : <div style={{ padding: 24 }}>{selectedPage === 'dashboard' ? 'Dashboard' : 'Módulo ainda não implementado.'}</div>}
        </Content>
      </Layout>
    </Layout>
  )
}
