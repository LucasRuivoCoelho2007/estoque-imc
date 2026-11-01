import { useState } from "react";
import { Layout } from "antd";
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
  const canManageStock = ["admin", "stock_manager"].includes(user.role);

  return (
    <Layout className="app-shell">
      <Header user={user} onLogout={onLogout} />

      <Layout>
        <Sidebar
          role={user.role}
          selectedKey={selectedPage}
          onSelect={setSelectedPage}
        />

        {/* Direciona cada opção do menu à tela correspondente ao perfil. */}
        <Content
          className="app-shell__content"
          style={{
            backgroundColor: colors.background,
          }}
        >
          {selectedPage === "usuarios" && user.role === "admin" ? (
            <UsersPage currentUserId={user.id} />
          ) : selectedPage === "setores" && user.role === "admin" ? (
            <DepartmentsPage />
          ) : selectedPage === "nova-requisicao" && user.role === "requester" ? (
            <NewRequisitionPage />
          ) : selectedPage === "minhas-requisicoes" && user.role === "requester" ? (
            <MyRequisitionsPage />
          ) : selectedPage === "pendentes" && ["admin", "stock_manager"].includes(user.role) ? (
            <IncomingRequisitionsPage />
          ) : selectedPage === "materiais" && canManageStock ? (
            <MaterialsPage />
          ) : selectedPage === "pagestoque" ? (
            <StockPage />
          ) : selectedPage === "alertas" ? (
            <LowStockPage />
          ) : selectedPage === "entradas" && canManageStock ? (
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
