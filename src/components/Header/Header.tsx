import {
  Avatar,
  Badge,
  Button,
  Dropdown,
  Layout,
  Space,
  Typography,
} from 'antd'

import {
  BellOutlined,
  UserOutlined,
  SettingOutlined,
  LogoutOutlined,
} from '@ant-design/icons'

import { colors } from '../../theme/colors'
import './Header.css'

const { Header: AntHeader } = Layout
const { Text } = Typography

const userMenuItems = [
  {
    key: 'profile',
    icon: <UserOutlined />,
    label: 'Meu perfil',
  },
  {
    key: 'settings',
    icon: <SettingOutlined />,
    label: 'Configurações',
  },
  {
    type: 'divider' as const,
  },
  {
    key: 'logout',
    icon: <LogoutOutlined />,
    label: 'Sair',
  },
]

export function Header() {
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
        <Badge count={3} size="small">
          <Button
            className="app-header__notification"
            type="text"
            shape="circle"
            icon={<BellOutlined />}
            style={{ color: colors.textOnPrimary }}
          />
        </Badge>

        <Dropdown
          menu={{ items: userMenuItems }}
          placement="bottomRight"
        >
          <Space className="app-header__user">
            <Avatar
              style={{
                backgroundColor: colors.secondary,
                color: colors.textOnPrimary,
              }}
              icon={<UserOutlined />}
            />

            <Text
              className="app-header__user-name"
              style={{ color: colors.textOnPrimary }}
            >
              Usuário
            </Text>
          </Space>
        </Dropdown>
      </Space>
    </AntHeader>
  )
}