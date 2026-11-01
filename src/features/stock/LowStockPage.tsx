import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Table, Tag, Typography } from "antd";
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

// Exibe materiais ativos que chegaram ou ficaram abaixo do estoque mínimo.
export default function LowStockPage() {
  const [materials, setMaterials] = useState<LowStockMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api<{ materials: LowStockMaterial[] }>(
        "/materials/low-stock",
      );
      setMaterials(result.materials);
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
  }, []);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  const columns = [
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
          columns={columns}
          dataSource={materials}
          loading={loading}
          locale={{ emptyText: "Nenhum alerta de estoque mínimo." }}
          pagination={{ pageSize: 10 }}
        />
      </section>
    </main>
  );
}
