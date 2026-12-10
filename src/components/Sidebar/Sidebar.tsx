import { useEffect, useState } from "react";
import { Badge, Button, Layout, Menu } from "antd";
import {
  DashboardOutlined,
  InboxOutlined,
  FileAddOutlined,
  FileTextOutlined,
  HistoryOutlined,
  UserOutlined,
  TeamOutlined,
  SettingOutlined,
  WarningOutlined,
  LogoutOutlined,
} from "@ant-design/icons";
import {
  api,
  SIDEBAR_NOTIFICATIONS_CHANGED_EVENT,
} from "../../api";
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
      { key: "materiais", label: "Cadastro de Materiais" },
      { key: "pagestoque", label: "Página do Estoque" },
      { key: "entradas", label: "Entradas" },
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
      { key: "minhas-requisicoes", label: "Minhas requisições" },
      { key: "pendentes", label: "Requisições recebidas" },
    ],
  },
  {
    key: "historico",
    icon: <HistoryOutlined />,
    label: "Histórico",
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

const roleMenuPermissions: Record<string, string[]> = {
  admin: [
    "dashboard",
    "estoque",
    "materiais",
    "pagestoque",
    "entradas",
    "alertas",
    "requisicoes",
    "nova-requisicao",
    "pendentes",
    "historico",
    "administracao",
    "usuarios",
    "setores",
  ],
  stock_manager: [
    "dashboard",
    "estoque",
    "materiais",
    "pagestoque",
    "entradas",
    "alertas",
    "requisicoes",
    "nova-requisicao",
    "pendentes",
    "historico",
  ],
  requester: [
    "dashboard",
    "estoque",
    "pagestoque",
    "alertas",
    "requisicoes",
    "nova-requisicao",
    "minhas-requisicoes",
  ],
};

export function Sidebar({
  role,
  selectedKey,
  onSelect,
  mobile = false,
  collapsed = false,
  onLogout,
}: {
  role: string;
  selectedKey: string;
  onSelect: (key: string) => void;
  mobile?: boolean;
  collapsed?: boolean;
  onLogout?: () => void;
}) {
  const [stockAlertCount, setStockAlertCount] = useState(0);
  const [pendingRequisitionCount, setPendingRequisitionCount] = useState(0);
  const canManageStock = ["admin", "stock_manager"].includes(role);
  const allowedPages = new Set(
    roleMenuPermissions[role] ?? roleMenuPermissions.requester,
  );

  useEffect(() => {
    let cancelled = false;

    async function loadStockAlertCount() {
      if (!canManageStock) {
        setStockAlertCount(0);
        return;
      }

      try {
        const expirationResult = await api<{ upcomingCount: number }>(
          "/materials/expiration-alerts",
        );
        const stockResult = await api<{ materials: { id: string }[] }>(
          "/materials/low-stock",
        );
        if (!cancelled) {
          setStockAlertCount(
            stockResult.materials.length + expirationResult.upcomingCount,
          );
        }
      } catch {
        if (!cancelled) setStockAlertCount(0);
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

    function refreshNotificationCounts() {
      void loadStockAlertCount();
      void loadPendingRequisitionCount();
    }

    function handleNotificationsChanged(event: Event) {
      const detail = (event as CustomEvent<{
        pendingRequisitionDelta?: number;
      }>).detail;
      const pendingRequisitionDelta = detail?.pendingRequisitionDelta;
      if (
        typeof pendingRequisitionDelta === "number" &&
        Number.isSafeInteger(pendingRequisitionDelta)
      ) {
        setPendingRequisitionCount((count) =>
          Math.max(0, count + pendingRequisitionDelta),
        );
      }
      refreshNotificationCounts();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        refreshNotificationCounts();
      }
    }

    refreshNotificationCounts();

    const intervalId = window.setInterval(() => {
      refreshNotificationCounts();
    }, 30_000);

    window.addEventListener(
      SIDEBAR_NOTIFICATIONS_CHANGED_EVENT,
      handleNotificationsChanged,
    );
    window.addEventListener("focus", refreshNotificationCounts);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener(
        SIDEBAR_NOTIFICATIONS_CHANGED_EVENT,
        handleNotificationsChanged,
      );
      window.removeEventListener("focus", refreshNotificationCounts);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [canManageStock]);

  const allowedRequisitionItems =
    role === "requester"
      ? new Set(["nova-requisicao", "minhas-requisicoes"])
      : new Set(["nova-requisicao", "pendentes"]);

  const items = menuItems
    .filter((item) => allowedPages.has(item.key))
    .map((item) => {
      if (!("children" in item) || !item.children) {
        return item;
      }

      const children = item.children.filter((child) =>
        allowedPages.has(child.key),
      );

      if (item.key === "estoque") {
        return {
          ...item,
          label: canManageStock ? (
            <Badge count={stockAlertCount} overflowCount={99} size="small">
              <span className="app-sidebar__notification-label">
                {item.label}
              </span>
            </Badge>
          ) : (
            item.label
          ),
          children: children
            .filter(
              (child) =>
                canManageStock ||
                !["materiais", "entradas"].includes(child.key),
            )
            .map((child) =>
              child.key === "alertas" && canManageStock
                ? {
                    ...child,
                    label: (
                      <Badge count={stockAlertCount} overflowCount={99} size="small">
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

      if (item.key === "requisicoes") {
        return {
          ...item,
          label: canManageStock ? (
            <Badge
              count={pendingRequisitionCount}
              overflowCount={99}
              size="small"
            >
              <span className="app-sidebar__notification-label">
                Requisições
              </span>
            </Badge>
          ) : (
            item.label
          ),
          children: children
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
      }

      return { ...item, children };
    });

  const menu = (
    <Menu
      className="app-sidebar__menu"
      mode="inline"
      selectedKeys={[selectedKey]}
      items={items}
      onClick={({ key }) => onSelect(key)}
      style={{ backgroundColor: colors.sidebar }}
      theme="light"
    />
  );

  if (mobile) {
    return menu;
  }

  return (
    <Sider
      collapsible
      collapsed={collapsed}
      trigger={null}
      width={240}
      collapsedWidth={72}
      className="app-sidebar"
      style={{ backgroundColor: colors.sidebar }}
    >
      {menu}
      {onLogout && (
        <Button
          type="text"
          className="app-sidebar__logout"
          icon={<LogoutOutlined />}
          onClick={onLogout}
          aria-label="Sair da conta"
          title="Sair da conta"
        >
          {!collapsed && "Sair da conta"}
        </Button>
      )}
    </Sider>
  );
}
