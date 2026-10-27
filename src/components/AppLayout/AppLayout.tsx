import { useState } from "react";
import { Layout } from "antd";
import { Header } from "../Header/Header";
import { Sidebar } from "../Sidebar/Sidebar";
import { UsersPage } from "../UsersPage";
import MaterialsPage from "../../features/materials/MaterialsPage";
import StockPage from "../../features/stock/StockPage";
import EntriesPage from "../../features/entries/EntriesPage";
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

  return (
    <Layout className="app-shell">
      <Header user={user} onLogout={onLogout} />

      <Layout>
        <Sidebar
          role={user.role}
          selectedKey={selectedPage}
          onSelect={setSelectedPage}
        />

        <Content
          className="app-shell__content"
          style={{
            backgroundColor: colors.background,
          }}
        >
          {selectedPage === "usuarios" && user.role === "admin" ? (
            <UsersPage currentUserId={user.id} />
          ) : selectedPage === "materiais" ? (
            <MaterialsPage />
          ) : selectedPage === "pagestoque" ? (
            <StockPage />
          ) : selectedPage === "entradas" ? (
            <EntriesPage />
          ) : (
            <div style={{ padding: 24 }}>
              {selectedPage === "dashboard"
                ? "Dashboard"
                : "Módulo ainda não implementado."}{" "}
            </div>
          )}
        </Content>
      </Layout>
    </Layout>
  );
}
