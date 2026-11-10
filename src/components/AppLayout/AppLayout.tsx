import { useState } from "react";
import { Layout } from "antd";
import { Header } from "../Header/Header";
import { Sidebar } from "../Sidebar/Sidebar";
import { UsersPage } from "../UsersPage";
import MaterialsPage from "../../features/materials/MaterialsPage";
import StockPage from "../../features/stock/StockPage";
import EntriesPage from "../../features/entries/EntriesPage";
import RequisitionsPage from "../../features/exits/requisitionsPage";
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

  return (
    <Layout className="app-shell">
      <Header
        user={user}
        onLogout={onLogout}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed((collapsed) => !collapsed)}
      />

      <Layout>
        <Sidebar
          role={user.role}
          selectedKey={selectedPage}
          onSelect={setSelectedPage}
          collapsed={sidebarCollapsed}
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
          ) : selectedPage === "materiais" ? (
            <MaterialsPage />
          ) : selectedPage === "pagestoque" ? (
            <StockPage />
          ) : selectedPage === "entradas" ? (
            <EntriesPage />
          ) : selectedPage === "nova-requisicao" ? (
            <RequisitionsPage />
          ) : (
            <div style={{ padding: 24 }}>Módulo ainda não implementado.</div>
          )}
        </Content>
      </Layout>
    </Layout>
  );
}
