import { useState } from "react";
import { Layout, Modal } from "antd";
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
import { colors } from "../../theme/colors";
import type { AuthUser } from "../../App";
import "./AppLayout.css";

const { Content } = Layout;

export function AppLayout({
  user,
  onLogout,
}: {
  user: AuthUser;
  onLogout: () => void;
}) {
  const [selectedPage, setSelectedPage] = useState("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const navigateToPage = (page: string) => setSelectedPage(page);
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

  return (
    <Layout className="app-shell">
      <Header
        user={user}
        onLogout={confirmLogout}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((collapsed) => !collapsed)}
      />

      <Layout>
        <Sidebar
          role={user.role}
          selectedKey={selectedPage}
          onSelect={setSelectedPage}
          collapsed={sidebarCollapsed}
          onLogout={confirmLogout}
        />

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
          ) : selectedPage === "nova-requisicao" &&
            user.role === "requester" ? (
            <NewRequisitionPage />
          ) : selectedPage === "minhas-requisicoes" &&
            user.role === "requester" ? (
            <MyRequisitionsPage />
          ) : selectedPage === "pendentes" && canManageStock ? (
            <IncomingRequisitionsPage isAdmin={user.role === "admin"} />
          ) : selectedPage === "materiais" ? (
            <MaterialsPage />
          ) : selectedPage === "pagestoque" ? (
            <StockPage />
          ) : selectedPage === "entradas" ? (
            <EntriesPage />
          ) : selectedPage === "alertas" ? (
            <LowStockPage />
          ) : (
            <div style={{ padding: 24 }}>Módulo ainda não implementado.</div>
          )}
        </Content>
      </Layout>
    </Layout>
  );
}
