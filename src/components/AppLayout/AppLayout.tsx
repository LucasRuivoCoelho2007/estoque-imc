import { useEffect, useState } from "react";
import { Drawer, Layout, Modal } from "antd";
import { Header } from "../Header/Header";
import { Sidebar } from "../Sidebar/Sidebar";
import { UsersPage } from "../UsersPage";
import { DepartmentsPage } from "../DepartmentsPage";
import { NewRequisitionPage } from "../../features/requisitions/NewRequisitionPage";
import {
  IncomingRequisitionsPage,
  MyRequisitionsPage,
} from "../../features/requisitions/RequisitionsPage";
import MaterialsPage from "../../features/materials/MaterialsPage";
import StockPage from "../../features/stock/StockPage";
import LowStockPage from "../../features/stock/LowStockPage";
import EntriesPage from "../../features/entries/EntriesPage";
import { DashboardPage } from "../../features/dashboard/DashboardPage";
import { HistoryPage } from "../../features/history/HistoryPage";
import { colors } from "../../theme/colors";
import type { AuthUser } from "../../App";
import "./AppLayout.css";

const { Content } = Layout;

const pagePaths: Record<string, string> = {
  dashboard: "/",
  estoque: "/estoque",
  materiais: "/produtos",
  pagestoque: "/estoque/consulta",
  entradas: "/entradas",
  alertas: "/alertas",
  requisicoes: "/requisicoes",
  "nova-requisicao": "/nova-requisicao",
  "minhas-requisicoes": "/minhas-requisicoes",
  pendentes: "/pendentes",
  historico: "/historico",
  relatorios: "/relatorios",
  administracao: "/administracao",
  usuarios: "/usuarios",
  setores: "/setores",
};

const rolePagePermissions: Record<string, string[]> = {
  admin: Object.keys(pagePaths),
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
    "relatorios",
  ],
  requester: [
    "dashboard",
    "estoque",
    "pagestoque",
    "alertas",
    "requisicoes",
    "nova-requisicao",
    "minhas-requisicoes",
    "historico",
  ],
};

function canAccessPage(role: string, page: string) {
  const allowedPages =
    rolePagePermissions[role] ?? rolePagePermissions.requester;

  return allowedPages.includes(page);
}

function resolvePage(pathname: string, role: string) {
  const page =
    pathname === "/produtos"
      ? "materiais"
      : Object.keys(pagePaths).find((key) => pagePaths[key] === pathname);

  if (!page || !canAccessPage(role, page)) {
    return "dashboard";
  }

  return page;
}

export function AppLayout({
  user,
  onLogout,
}: {
  user: AuthUser;
  onLogout: () => void;
}) {
  const [selectedPage, setSelectedPage] = useState(() =>
    resolvePage(window.location.pathname, user.role),
  );
  const [isMobile, setIsMobile] = useState(() =>
    window.matchMedia("(max-width: 767px)").matches,
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const canManageStock = ["admin", "stock_manager"].includes(user.role);

  const confirmLogout = () => {
    Modal.confirm({
      centered: true,
      title: "Confirmar saída",
      content: "Deseja sair da conta?",
      okText: "Sair",
      cancelText: "Cancelar",
      okButtonProps: { danger: true },
      transitionName: "ant-fade",
      maskTransitionName: "ant-fade",
      onOk: onLogout,
    });
  };

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const syncViewport = () => {
      setIsMobile(mediaQuery.matches);
      if (!mediaQuery.matches) setMobileNavOpen(false);
    };

    mediaQuery.addEventListener("change", syncViewport);
    return () => mediaQuery.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    function syncPageFromLocation() {
      const page = resolvePage(window.location.pathname, user.role);
      setSelectedPage(page);

      if (window.location.pathname !== pagePaths[page]) {
        window.history.replaceState({}, "", pagePaths[page]);
      }
    }

    window.addEventListener("popstate", syncPageFromLocation);
    syncPageFromLocation();

    return () => window.removeEventListener("popstate", syncPageFromLocation);
  }, [user.role]);

  function navigateToPage(page: string) {
    setMobileNavOpen(false);

    if (!canAccessPage(user.role, page)) {
      setSelectedPage("dashboard");
      window.history.pushState({}, "", pagePaths.dashboard);
      return;
    }

    const path = pagePaths[page];
    if (!path) return;

    window.history.pushState({}, "", path);
    setSelectedPage(page);
  }

  return (
    <Layout className="app-shell">
      <Header
        user={user}
        onLogout={confirmLogout}
        isMobile={isMobile}
        onOpenMenu={() => setMobileNavOpen(true)}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((collapsed) => !collapsed)}
      />

      <Layout>
        {isMobile ? (
          <Drawer
            className="app-shell__mobile-nav"
            title="Navegação"
            placement="left"
            width={280}
            open={mobileNavOpen}
            onClose={() => setMobileNavOpen(false)}
            destroyOnHidden
          >
            <Sidebar
              role={user.role}
              selectedKey={selectedPage}
              onSelect={navigateToPage}
              mobile
            />
          </Drawer>
        ) : (
          <Sidebar
            role={user.role}
            selectedKey={selectedPage}
            onSelect={navigateToPage}
            collapsed={sidebarCollapsed}
            onLogout={confirmLogout}
          />
        )}

        <Content
          className="app-shell__content"
          style={{
            backgroundColor: colors.background,
          }}
        >
          {selectedPage === "dashboard" ? (
            <DashboardPage
              userName={user.name}
              role={user.role}
              onNavigate={navigateToPage}
            />
          ) : selectedPage === "usuarios" && user.role === "admin" ? (
            <UsersPage currentUserId={user.id} />
          ) : selectedPage === "setores" && user.role === "admin" ? (
            <DepartmentsPage />
          ) : selectedPage === "nova-requisicao" ? (
            <NewRequisitionPage />
          ) : selectedPage === "minhas-requisicoes" &&
            user.role === "requester" ? (
            <MyRequisitionsPage />
          ) : selectedPage === "pendentes" && canManageStock ? (
            <IncomingRequisitionsPage isAdmin={user.role === "admin"} />
          ) : selectedPage === "materiais" && canManageStock ? (
            <MaterialsPage />
          ) : selectedPage === "pagestoque" ? (
            <StockPage />
          ) : selectedPage === "entradas" && canManageStock ? (
            <EntriesPage />
          ) : selectedPage === "historico" ? (
            <HistoryPage />
          ) : selectedPage === "alertas" ? (
            <LowStockPage role={user.role} />
          ) : (
            <div className="app-page">Módulo ainda não implementado.</div>
          )}
        </Content>
      </Layout>
    </Layout>
  );
}
