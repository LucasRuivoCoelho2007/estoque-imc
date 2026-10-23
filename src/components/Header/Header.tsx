import {
  Dropdown,
  Layout,
  Space,
  Typography,
} from 'antd'

import {
  LogoutOutlined,
} from '@ant-design/icons'

import { colors } from '../../theme/colors'
import './Header.css'

const { Header: AntHeader } = Layout
const { Text } = Typography

const userMenuItems = [
  {
    key: 'logout',
    icon: <LogoutOutlined />,
    label: 'Sair',
  },
]

export function Header({ user, onLogout }: { user: { name: string }; onLogout: () => void }) {
  return (
    <AntHeader
      className="app-header"
      style={{
        backgroundColor: colors.header,
        borderBottom: `1px solid ${colors.primaryDark}`,
      }}
    >
      <Text
        strong
        className="app-header__title"
        style={{ color: colors.textOnPrimary }}
      >
        Sistema de Estoque
      </Text>

      <Space size="large">
        <Dropdown
          menu={{ items: userMenuItems, onClick: ({ key }) => { if (key === 'logout') onLogout() } }}
          placement="bottomRight"
        >
          <Space className="app-header__user">
            <Text
              className="app-header__user-name"
              style={{ color: colors.textOnPrimary }}
            >
              {user.name}
            </Text>
          </Space>
        </Dropdown>
      </Space>
    </AntHeader>
  )
}
