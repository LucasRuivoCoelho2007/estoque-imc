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

const { Header: AntHeader } = Layout
const { Text } = Typography

export function Header() {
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

  return (
    <AntHeader
        style={{
            height: 64,
            backgroundColor: colors.header,
            borderBottom: `1px solid ${colors.primaryDark}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
        }}
    >
      {/* Lado esquerdo */}
     <Text
        strong
        style={{
            color: colors.textOnPrimary,
            fontSize: 18,
            fontWeight: 600,
        }}
        >
        Sistema de Estoque
     </Text>

      {/* Lado direito */}
      <Space size="large">
        {/* Notificações */}
        <Badge count={3} size="small">
          <Button
                type="text"
                shape="circle"
                icon={<BellOutlined />}
                style={{
                    color: colors.textOnPrimary,
                    fontSize: 18,
                }}
            />
        </Badge>

        {/* Usuário */}
        <Dropdown
          menu={{ items: userMenuItems }}
          placement="bottomRight"
        >
          <Space
            style={{
              cursor: 'pointer',
            }}
          >
            <Avatar
                style={{
                    backgroundColor: colors.secondary,
                    color: colors.textOnPrimary,
                }}
                icon={<UserOutlined />}
            />

            <Text
                style={{
                    color: colors.textOnPrimary,
                    fontWeight: 600,
                }}
                >
                Usuário
            </Text>
          </Space>
        </Dropdown>
      </Space>
    </AntHeader>
  )
}