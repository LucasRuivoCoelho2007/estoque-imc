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

type UserRequisition = {
  id: string;
  status: string;
  createdAt: string;
  notes: string | null;
};

const requisitionStatusLabels: Record<string, string> = {
  pending: "Pendente de análise",
  approved: "Aprovada",
  rejected: "Negada",
  fulfilled: "Atendida",
  cancelled: "Cancelada",
};

const requisitionStatusColors: Record<string, string> = {
  pending: "gold",
  approved: "green",
  fulfilled: "green",
  rejected: "red",
  cancelled: "default",
};

export default function LowStockPage({ role }: { role: string }) {
  const isRequester = role === "requester";
  const [materials, setMaterials] = useState<LowStockMaterial[]>([]);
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
      } else {
        const result = await api<{ materials: LowStockMaterial[] }>(
          "/materials/low-stock",
        );
        setMaterials(result.materials);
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
            Alertas de estoque mínimo
          </Typography.Title>
          <Typography.Paragraph style={{ margin: 0 }} type="secondary">
            Materiais ativos com saldo igual ou inferior ao mínimo configurado.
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
          description="A lista é atualizada ao abrir esta tela ou ao selecionar Atualizar."
        />
      ) : !loading ? (
        <Alert
          type="success"
          showIcon
          message="Nenhum material abaixo do estoque mínimo."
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
    </main>
  );
}
