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
import './Sidebar.css'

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

const roleMenuPermissions: Record<string, string[]> = {
  admin: ['dashboard', 'estoque', 'produtos', 'entradas', 'alertas', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'pendentes', 'entregas', 'historico', 'relatorios', 'administracao', 'usuarios', 'setores'],
  stock_manager: ['dashboard', 'estoque', 'produtos', 'entradas', 'alertas', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'pendentes', 'entregas', 'historico', 'relatorios'],
  requester: ['dashboard', 'requisicoes', 'nova-requisicao', 'minhas-requisicoes', 'historico'],
}

function filterMenuByRole(role: string) {
  const allowed = roleMenuPermissions[role] ?? roleMenuPermissions.requester

  const filterMenu = (items: typeof menuItems) => items
    .filter((item) => allowed.includes(item.key) || item.key === 'dashboard')
    .map((item) => {
      if (!item.children) return item
      const children = item.children.filter((child) => allowed.includes(child.key))
      return children.length > 0 ? { ...item, children } : null
    })
    .filter(Boolean)

  return filterMenu(menuItems)
}

export function Sidebar({ role, selectedKey, onSelect }: { role: string; selectedKey: string; onSelect: (key: string) => void }) {
  const items = filterMenuByRole(role)

  return (
    <Sider
      collapsible
      width={240}
      collapsedWidth={72}
      style={{
        backgroundColor: colors.sidebar,
      }}
    >
      <Menu
        className="app-sidebar__menu"
        mode="inline"
        selectedKeys={[selectedKey]}
        defaultOpenKeys={['estoque', 'requisicoes']}
        items={items}
        onClick={({ key }) => onSelect(key)}
        style={{
          backgroundColor: colors.sidebar,
        }}
        theme="light"
      />
    </Sider>
  )
}
