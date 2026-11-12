import {
  Button,
  Dropdown,
  Layout,
  Space,
  Typography,
} from 'antd'

import {
  LogoutOutlined,
  MenuOutlined,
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

export function Header({
  user,
  onLogout,
  onOpenMenu,
}: {
  user: { name: string };
  onLogout: () => void;
  onOpenMenu: () => void;
}) {
  return (
    <AntHeader
      className="app-header"
      style={{
        backgroundColor: colors.header,
        borderBottom: `1px solid ${colors.primaryDark}`,
      }}
    >
      <div className="app-header__brand">
        <Button
          className="app-header__menu-button"
          type="text"
          icon={<MenuOutlined />}
          aria-label="Abrir menu de navegação"
          onClick={onOpenMenu}
        />
        <Text
          strong
          className="app-header__title"
          style={{ color: colors.textOnPrimary }}
        >
          Sistema de Estoque
        </Text>
      </div>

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
