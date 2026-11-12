import { useCallback, useEffect, useState } from "react";
import { Alert, Table, Tag, Typography } from "antd";
import { ApiError, api } from "../../api";

type RequisitionItem = {
  materialId: string;
  name: string;
  unit: string;
  quantity: number;
};

type Requisition = {
  id: string;
  status: string;
  createdAt: string;
  requesterName: string;
  departmentName: string;
  items: RequisitionItem[];
};

// Compartilha a tabela detalhada entre a consulta pessoal e a do almoxarifado.
function RequisitionList({
  endpoint,
  title,
  emptyText,
  showRequester,
}: {
  endpoint: string;
  title: string;
  emptyText: string;
  showRequester: boolean;
}) {
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRequisitions = useCallback(async () => {
    try {
      const result = await api<{ requisitions: Requisition[] }>(endpoint);
      setRequisitions(result.requisitions);
      setError("");
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401) return;
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível carregar as requisições.",
      );
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    void Promise.resolve().then(loadRequisitions);
  }, [loadRequisitions]);

  const columns = [
    {
      title: "Nº",
      dataIndex: "id",
      key: "id",
      render: (id: string) => `#${id}`,
    },
    ...(showRequester
      ? [{ title: "Solicitante", dataIndex: "requesterName", key: "requesterName" }]
      : []),
    { title: "Setor", dataIndex: "departmentName", key: "departmentName" },
    {
      title: "Data e hora",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (value: string) =>
        new Intl.DateTimeFormat("pt-BR", {
          dateStyle: "short",
          timeStyle: "short",
        }).format(new Date(value)),
    },
    {
      title: "Produtos",
      dataIndex: "items",
      key: "items",
      render: (items: RequisitionItem[]) =>
        `${items.length} ${items.length === 1 ? "produto" : "produtos"}`,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status: string) => (
        <Tag color={status === "pending" ? "gold" : "default"}>
          {status === "pending" ? "Pendente de análise" : status}
        </Tag>
      ),
    },
  ];

  return (
    <section className="app-page">
      <Typography.Title level={2}>{title}</Typography.Title>
      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          style={{ marginBottom: 16 }}
        />
      )}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={requisitions}
        loading={loading}
        locale={{ emptyText }}
        scroll={{ x: showRequester ? 760 : 640 }}
        expandable={{
          expandedRowRender: (request: Requisition) => (
            <Table
              rowKey="materialId"
              size="small"
              pagination={false}
              dataSource={request.items}
              columns={[
                { title: "Produto", dataIndex: "name", key: "name" },
                {
                  title: "Quantidade solicitada",
                  dataIndex: "quantity",
                  key: "quantity",
                  render: (quantity: number, item: RequisitionItem) =>
                    `${quantity} ${item.unit}`,
                },
              ]}
              scroll={{ x: 400 }}
            />
          ),
        }}
      />
    </section>
  );
}

export function MyRequisitionsPage() {
  return (
    <RequisitionList
      endpoint="/requisitions/mine"
      title="Minhas requisições"
      emptyText="Você ainda não enviou requisições."
      showRequester={false}
    />
  );
}

export function IncomingRequisitionsPage() {
  return (
    <RequisitionList
      endpoint="/requisitions"
      title="Requisições recebidas"
      emptyText="Ainda não há requisições recebidas."
      showRequester
    />
  );
}
