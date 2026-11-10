import { Layout, Menu } from "antd";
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
} from "@ant-design/icons";
import { colors } from "../../theme/colors";
import "./Sidebar.css";

const { Sider } = Layout;

const menuItems = [
  {
    key: "dashboard",
    icon: <DashboardOutlined />,
    label: "Dashboard",
  },
  {
    key: "estoque",
    icon: <InboxOutlined />,
    label: "Estoque",
    children: [
      {
        key: "materiais",
        label: "Cadastro de Materiais",
      },
      {
        key: "pagestoque",
        label: "Página do Estoque",
      },
      {
        key: "entradas",
        label: "Entradas",
      },
      {
        key: "alertas",
        icon: <WarningOutlined />,
        label: "Alertas",
      },
    ],
  },
  {
    key: "requisicoes",
    icon: <FileTextOutlined />,
    label: "Requisições",
    children: [
      {
        key: "nova-requisicao",
        icon: <FileAddOutlined />,
        label: "Nova requisição",
      },
      {
        key: "minhas-requisicoes",
        label: "Minhas requisições",
      },
      {
        key: "pendentes",
        label: "Pendentes",
      },
    ],
  },
  {
    key: "entregas",
    icon: <TruckOutlined />,
    label: "Entregas",
  },
  {
    key: "historico",
    icon: <HistoryOutlined />,
    label: "Histórico",
  },
  {
    key: "relatorios",
    icon: <BarChartOutlined />,
    label: "Relatórios",
  },
  {
    key: "administracao",
    icon: <SettingOutlined />,
    label: "Administração",
    children: [
      {
        key: "usuarios",
        icon: <UserOutlined />,
        label: "Usuários",
      },
      {
        key: "setores",
        icon: <TeamOutlined />,
        label: "Setores",
      },
    ],
  },
];

export function Sidebar({
  role,
  selectedKey,
  onSelect,
  collapsed,
}: {
  role: string;
  selectedKey: string;
  onSelect: (key: string) => void;
  collapsed: boolean;
}) {
  const items =
    role === "admin"
      ? menuItems
      : menuItems.filter((item) => item.key !== "administracao");

  return (
    <Sider
      collapsible
      collapsed={collapsed}
      trigger={null}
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
        defaultOpenKeys={["estoque", "requisicoes"]}
        items={items}
        onClick={({ key }) => onSelect(key)}
        style={{
          backgroundColor: colors.sidebar,
        }}
        theme="light"
      />
    </Sider>
  );
}
