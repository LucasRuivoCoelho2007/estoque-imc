import { Layout } from 'antd'
import { Header } from '../Header/Header'
import { Sidebar } from '../Sidebar/Sidebar'
import { colors } from '../../theme/colors'

const { Content } = Layout

export function AppLayout() {
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header />

      <Layout>
        <Sidebar />

        <Content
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