import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { api } from "../../api";
import "./StockPage.css";

type LowStockMaterial = {
  id: string;
  name: string;
  unit: string;
  currentStock: number;
  minimumStock: number;
  missingQuantity: number;
};

type ExpirationAlert = {
  id: string;
  materialName: string;
  unit: string;
  lotNumber: string;
  expirationDate: string;
  currentQuantity: number;
  expiredQuantity: number;
  daysUntilExpiration: number;
};

type UserRequisition = {
  id: string;
  status: string;
  createdAt: string;
  notes: string | null;
};

const requisitionStatusLabels: Record<string, string> = {
  pending: "Pendente de análise",
  approved: "Aprovada",
  partially_approved: "Parcialmente aprovada",
  rejected: "Negada",
  fulfilled: "Atendida",
  cancelled: "Cancelada",
};

const requisitionStatusColors: Record<string, string> = {
  pending: "gold",
  approved: "green",
  partially_approved: "gold",
  fulfilled: "green",
  rejected: "red",
  cancelled: "default",
};

export default function LowStockPage({ role }: { role: string }) {
  const isRequester = role === "requester";
  const [materials, setMaterials] = useState<LowStockMaterial[]>([]);
  const [expirationAlerts, setExpirationAlerts] = useState<ExpirationAlert[]>([]);
  const [requisitions, setRequisitions] = useState<UserRequisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      if (isRequester) {
        const result = await api<{ requisitions: UserRequisition[] }>(
          "/requisitions/mine",
        );
        setRequisitions(result.requisitions);
        setExpirationAlerts([]);
      } else {
        const expirationResult = await api<{ lots: ExpirationAlert[] }>(
          "/materials/expiration-alerts",
        );
        const stockResult = await api<{ materials: LowStockMaterial[] }>(
          "/materials/low-stock",
        );
        setMaterials(stockResult.materials);
        setExpirationAlerts(expirationResult.lots);
      }
      setError("");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível carregar os alertas de estoque mínimo.",
      );
    } finally {
      setLoading(false);
    }
  }, [isRequester]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const stockColumns: ColumnsType<LowStockMaterial> = [
    { title: "Material", dataIndex: "name", key: "name" },
    { title: "Unidade", dataIndex: "unit", key: "unit" },
    { title: "Saldo atual", dataIndex: "currentStock", key: "currentStock" },
    {
      title: "Estoque mínimo",
      dataIndex: "minimumStock",
      key: "minimumStock",
    },
    {
      title: "Quantidade abaixo do mínimo",
      dataIndex: "missingQuantity",
      key: "missingQuantity",
    },
    {
      title: "Situação",
      key: "status",
      render: (_: unknown, material: LowStockMaterial) => (
        <Tag color={material.currentStock === 0 ? "red" : "gold"}>
          {material.currentStock === 0 ? "Sem estoque" : "Estoque baixo"}
        </Tag>
      ),
    },
  ];

  const expirationColumns: ColumnsType<ExpirationAlert> = [
    { title: "Material", dataIndex: "materialName", key: "materialName" },
    { title: "Lote", dataIndex: "lotNumber", key: "lotNumber" },
    {
      title: "Validade",
      dataIndex: "expirationDate",
      key: "expirationDate",
      render: (date: string) =>
        new Intl.DateTimeFormat("pt-BR", {
          dateStyle: "short",
          timeZone: "UTC",
        }).format(new Date(`${date.slice(0, 10)}T00:00:00Z`)),
    },
    {
      title: "Quantidade no lote",
      dataIndex: "currentQuantity",
      key: "currentQuantity",
      render: (quantity: number, lot: ExpirationAlert) =>
        lot.daysUntilExpiration < 0
          ? `Baixada: ${lot.expiredQuantity || quantity} ${lot.unit}`
          : `${quantity} ${lot.unit} disponível`,
    },
    {
      title: "Situação",
      dataIndex: "daysUntilExpiration",
      key: "status",
      render: (days: number) => (
        <Tag color={days < 0 ? "red" : days === 0 ? "volcano" : "gold"}>
          {days < 0
            ? `Vencido há ${Math.abs(days)} ${Math.abs(days) === 1 ? "dia" : "dias"}`
            : days === 0
              ? "Vence hoje"
              : `Vence em ${days} ${days === 1 ? "dia" : "dias"}`}
        </Tag>
      ),
    },
  ];

  const requisitionColumns: ColumnsType<UserRequisition> = [
    { title: "Nº da requisição", dataIndex: "id", key: "id" },
    {
      title: "Data de envio",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (value: string) =>
        new Intl.DateTimeFormat("pt-BR", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(new Date(value)),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={requisitionStatusColors[status] ?? "default"}>
          {requisitionStatusLabels[status] ?? status}
        </Tag>
      ),
    },
    {
      title: "Comentário do responsável",
      dataIndex: "notes",
      key: "notes",
      render: (comment: string | null) => comment || "—",
    },
  ];

  if (isRequester) {
    return (
      <main className="stock-page">
        <header className="stock-page__header">
          <div>
            <Typography.Title level={2} style={{ margin: "0 0 6px" }}>
              Status de requisições
            </Typography.Title>
            <Typography.Paragraph style={{ margin: 0 }} type="secondary">
              Acompanhe a análise das suas requisições e os comentários deixados
              pelo responsável.
            </Typography.Paragraph>
          </div>
          <Button onClick={() => void loadAlerts()} loading={loading}>
            Atualizar
          </Button>
        </header>

        {error && <Alert type="error" showIcon message={error} />}

        <section className="stock-page__panel">
          <Table
            rowKey="id"
            columns={requisitionColumns}
            dataSource={requisitions}
            loading={loading}
            locale={{
              emptyText: "Você ainda não enviou requisições.",
            }}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 700 }}
          />
        </section>
      </main>
    );
  }

  return (
    <main className="stock-page">
      <header className="stock-page__header">
        <div>
          <Typography.Title level={2} style={{ margin: "0 0 6px" }}>
            Alertas de estoque e validade
          </Typography.Title>
          <Typography.Paragraph style={{ margin: 0 }} type="secondary">
            Materiais abaixo do estoque mínimo e lotes vencidos ou com validade nos próximos 7 dias.
          </Typography.Paragraph>
        </div>
        <Button onClick={() => void loadAlerts()} loading={loading}>
          Atualizar
        </Button>
      </header>

      {error ? (
        <Alert type="error" showIcon message={error} />
      ) : materials.length > 0 ? (
        <Alert
          type="warning"
          showIcon
          message={`${materials.length} ${materials.length === 1 ? "material precisa" : "materiais precisam"} de reposição.`}
        />
      ) : expirationAlerts.length === 0 && !loading ? (
        <Alert
          type="success"
          showIcon
          message="Nenhum alerta de estoque ou validade."
        />
      ) : null}

      <section className="stock-page__panel">
        <Table
          rowKey="id"
          columns={stockColumns}
          dataSource={materials}
          loading={loading}
          locale={{ emptyText: "Nenhum alerta de estoque mínimo." }}
          pagination={{ pageSize: 10 }}
        />
      </section>

      <section className="stock-page__panel">
        <Typography.Title level={3}>Validade dos lotes</Typography.Title>
        {expirationAlerts.length > 0 && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            message={`${expirationAlerts.length} ${expirationAlerts.length === 1 ? "lote vencido ou próximo do vencimento" : "lotes vencidos ou próximos do vencimento"}.`}
            description="Lotes vencidos são baixados automaticamente do estoque e registrados no histórico como saída por vencimento."
          />
        )}
        <Table
          rowKey="id"
          columns={expirationColumns}
          dataSource={expirationAlerts}
          loading={loading}
          locale={{ emptyText: "Nenhum lote vencido ou próximo do vencimento." }}
          pagination={{ pageSize: 10 }}
          scroll={{ x: 700 }}
        />
      </section>
    </main>
  );
}
