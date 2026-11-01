import { useEffect, useState } from "react";
import { Badge, Layout, Menu } from "antd";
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
} from "@ant-design/icons";
import { api } from "../../api";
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
        label: "Requisições recebidas",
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
}: {
  role: string;
  selectedKey: string;
  onSelect: (key: string) => void;
}) {
  const [lowStockCount, setLowStockCount] = useState(0);
  const [pendingRequisitionCount, setPendingRequisitionCount] = useState(0);
  const canManageStock = ["admin", "stock_manager"].includes(role);

  // Atualiza os contadores de estoque e requisições exibidos no menu.
  useEffect(() => {
    let cancelled = false;

    async function loadLowStockCount() {
      try {
        const result = await api<{ materials: { id: string }[] }>(
          "/materials/low-stock",
        );
        if (!cancelled) setLowStockCount(result.materials.length);
      } catch {
        if (!cancelled) setLowStockCount(0);
      }
    }

    async function loadPendingRequisitionCount() {
      if (!canManageStock) {
        setPendingRequisitionCount(0);
        return;
      }

      try {
        const result = await api<{ count: number }>(
          "/requisitions/pending/count",
        );
        if (!cancelled) setPendingRequisitionCount(result.count);
      } catch {
        if (!cancelled) setPendingRequisitionCount(0);
      }
    }

    void loadLowStockCount();
    void loadPendingRequisitionCount();
    const intervalId = window.setInterval(() => {
      void loadLowStockCount();
      void loadPendingRequisitionCount();
    }, 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [canManageStock, selectedKey]);

  // Exibe a cada perfil somente as opções de requisição que ele pode usar.
  const allowedRequisitionItems =
    role === "requester"
      ? new Set(["nova-requisicao", "minhas-requisicoes"])
      : new Set(["pendentes"]);
  const items = menuItems
    .filter((item) => role === "admin" || item.key !== "administracao")
    .map((item) => {
      if (item.key === "estoque" && "children" in item) {
        return {
          ...item,
          label: (
            <Badge
              count={lowStockCount}
              overflowCount={99}
              size="small"
              offset={[8, 0]}
            >
              <span className="app-sidebar__notification-label">Estoque</span>
            </Badge>
          ),
          children: item.children
            ?.filter(
              (child) =>
                canManageStock || !["materiais", "entradas"].includes(child.key),
            )
            .map((child) =>
              child.key === "alertas"
                ? {
                    ...child,
                    label: (
                      <Badge
                        count={lowStockCount}
                        overflowCount={99}
                        size="small"
                        offset={[8, 0]}
                      >
                        <span className="app-sidebar__notification-label">
                          Alertas
                        </span>
                      </Badge>
                    ),
                  }
                : child,
            ),
        };
      }
      if (item.key !== "requisicoes" || !("children" in item)) return item;
      if (!item.children) return item;
      return {
        ...item,
        label: canManageStock ? (
          <Badge
            count={pendingRequisitionCount}
            overflowCount={99}
            size="small"
            offset={[8, 0]}
          >
            <span className="app-sidebar__notification-label">
              Requisições
            </span>
          </Badge>
        ) : (
          item.label
        ),
        children: item.children
          .filter((child) => allowedRequisitionItems.has(child.key))
          .map((child) =>
            child.key === "pendentes" && canManageStock
              ? {
                  ...child,
                  label: (
                    <Badge
                      count={pendingRequisitionCount}
                      overflowCount={99}
                      size="small"
                      offset={[0, 0]}
                    >
                      <span className="app-sidebar__notification-label">
                        Requisições recebidas
                      </span>
                    </Badge>
                  ),
                }
              : child,
          ),
      };
    });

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
