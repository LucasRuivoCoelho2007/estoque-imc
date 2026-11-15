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
  MenuFoldOutlined,
  MenuUnfoldOutlined,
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
  isMobile,
  sidebarCollapsed,
  onToggleSidebar,
}: {
  user: { name: string };
  onLogout: () => void;
  onOpenMenu: () => void;
  isMobile: boolean;
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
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
        {isMobile ? (
          <Button
            className="app-header__menu-button"
            type="text"
            icon={<MenuOutlined />}
            aria-label="Abrir menu de navegação"
            onClick={onOpenMenu}
          />
        ) : (
          <Button
            type="text"
            className="app-header__sidebar-toggle"
            icon={sidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            aria-label={sidebarCollapsed ? 'Abrir menu lateral' : 'Recolher menu lateral'}
            title={sidebarCollapsed ? 'Abrir menu lateral' : 'Recolher menu lateral'}
            onClick={onToggleSidebar}
          />
        )}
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
