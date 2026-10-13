import { Layout } from 'antd'
import { Header } from '../Header/Header'
import { Sidebar } from '../Sidebar/Sidebar'
import { colors } from '../../theme/colors'
import './AppLayout.css'

const { Content } = Layout

export function AppLayout() {
  return (
    <Layout className="app-shell">
      <Header />

      <Layout>
        <Sidebar />

        <Content
          className="app-shell__content"
          style={{
            backgroundColor: colors.background,
          }}
        >
          Conteúdo
        </Content>
      </Layout>
    </Layout>
  )
}