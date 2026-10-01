import { Layout, Menu } from 'antd'
import {
  DashboardOutlined,
  InboxOutlined,
  FileAddOutlined,
  FileTextOutlined,
  TruckOutlined,
  HistoryOutlined,
  BarChartOutlined,
  UserOutlined,
  TeamOutlined,
  SettingOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { colors } from '../../theme/colors'

const { Sider } = Layout

const menuItems = [
  {
    key: 'dashboard',
    icon: <DashboardOutlined />,
    label: 'Dashboard',
  },
  {
    key: 'estoque',
    icon: <InboxOutlined />,
    label: 'Estoque',
    children: [
      {
        key: 'produtos',
        label: 'Produtos',
      },
      {
        key: 'entradas',
        label: 'Entradas',
      },
      {
        key: 'alertas',
        icon: <WarningOutlined />,
        label: 'Alertas',
      },
    ],
  },
  {
    key: 'requisicoes',
    icon: <FileTextOutlined />,
    label: 'Requisições',
    children: [
      {
        key: 'nova-requisicao',
        icon: <FileAddOutlined />,
        label: 'Nova requisição',
      },
      {
        key: 'minhas-requisicoes',
        label: 'Minhas requisições',
      },
      {
        key: 'pendentes',
        label: 'Pendentes',
      },
    ],
  },
  {
    key: 'entregas',
    icon: <TruckOutlined />,
    label: 'Entregas',
  },
  {
    key: 'historico',
    icon: <HistoryOutlined />,
    label: 'Histórico',
  },
  {
    key: 'relatorios',
    icon: <BarChartOutlined />,
    label: 'Relatórios',
  },
  {
    key: 'administracao',
    icon: <SettingOutlined />,
    label: 'Administração',
    children: [
      {
        key: 'usuarios',
        icon: <UserOutlined />,
        label: 'Usuários',
      },
      {
        key: 'setores',
        icon: <TeamOutlined />,
        label: 'Setores',
      },
    ],
  },
]

export function Sidebar() {
  return (
    <Sider
      collapsible
      width={240}
      collapsedWidth={72}
      style={{
        backgroundColor: colors.sidebar,
        fontSize: 25,
        fontWeight: 600,
      }}
    >

      <Menu
        mode="inline"
        defaultSelectedKeys={['dashboard']}
        defaultOpenKeys={['estoque', 'requisicoes']}
        items={menuItems}
        style={{
          backgroundColor: colors.sidebar,
          border: 'none',
        }}
        theme="light"
      />
    </Sider>
  )
}