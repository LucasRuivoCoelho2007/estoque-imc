import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Row,
  Statistic,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  AppstoreOutlined,
  FileAddOutlined,
  FileTextOutlined,
  InboxOutlined,
  PlusOutlined,
  ReloadOutlined,
  WarningFilled,
  WarningOutlined,
} from "@ant-design/icons";
import { api } from "../../api";
import "./DashboardPage.css";

type LowStockMaterial = {
  id: string;
  name: string;
  unit: string | null;
  currentStock: number;
  minimumStock: number;
  missingQuantity: number;
};

type RecentMovement = {
  id: string;
  materialName: string;
  type: "entry" | "exit" | "adjustment" | "expired";
  quantity: number;
  occurredAt: string;
  userName: string;
};

type DashboardData = {
  productCount: number;
  pendingRequisitionsCount: number;
  lowStockCount: number;
  lowStockMaterials: LowStockMaterial[];
  recentMovements: RecentMovement[];
};

const movementLabels: Record<RecentMovement["type"], string> = {
  entry: "Entrada",
  exit: "Saída",
  adjustment: "Ajuste",
  expired: "Saída por vencimento",
};

const movementColors: Record<RecentMovement["type"], string> = {
  entry: "green",
  exit: "blue",
  adjustment: "gold",
  expired: "red",
};

const lowStockColumns: ColumnsType<LowStockMaterial> = [
  { title: "Produto", dataIndex: "name", key: "name" },
  { title: "Unidade", dataIndex: "unit", key: "unit", render: (unit) => unit || "—" },
  {
    title: "Saldo",
    dataIndex: "currentStock",
    key: "currentStock",
    render: (stock: number, material: LowStockMaterial) => (
      <Tag color={stock <= material.minimumStock ? "red" : "green"}>
        {stock}
      </Tag>
    ),
  },
  { title: "Mínimo", dataIndex: "minimumStock", key: "minimumStock" },
  {
    title: "Faltam",
    dataIndex: "missingQuantity",
    key: "missingQuantity",
    render: (quantity: number) => (
      <Typography.Text strong type="danger">
        {quantity}
      </Typography.Text>
    ),
  },
];

const movementColumns: ColumnsType<RecentMovement> = [
  { title: "Produto", dataIndex: "materialName", key: "materialName" },
  {
    title: "Movimentação",
    dataIndex: "type",
    key: "type",
    render: (type: RecentMovement["type"]) => (
      <Tag color={movementColors[type]}>{movementLabels[type]}</Tag>
    ),
  },
  { title: "Quantidade", dataIndex: "quantity", key: "quantity" },
  { title: "Responsável", dataIndex: "userName", key: "userName" },
  {
    title: "Data",
    dataIndex: "occurredAt",
    key: "occurredAt",
    render: (value: string) =>
      new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(value)),
  },
];

export function DashboardPage({
  userName,
  role,
  onNavigate,
}: {
  userName: string;
  role: string;
  onNavigate: (page: string) => void;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api<DashboardData>("/dashboard");
      setData(result);
      setError("");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível carregar os dados do dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadDashboard);
  }, [loadDashboard]);

  const shortcuts =
    role === "requester"
      ? [
          { key: "nova-requisicao", label: "Nova requisição", icon: <FileAddOutlined /> },
          { key: "minhas-requisicoes", label: "Minhas requisições", icon: <FileTextOutlined /> },
          { key: "pagestoque", label: "Consultar estoque", icon: <InboxOutlined /> },
          { key: "alertas", label: "Alertas de estoque", icon: <WarningOutlined /> },
        ]
      : [
          { key: "materiais", label: "Produtos", icon: <AppstoreOutlined /> },
          { key: "entradas", label: "Registrar entrada", icon: <PlusOutlined /> },
          { key: "nova-requisicao", label: "Nova requisição", icon: <FileAddOutlined /> },
          { key: "pendentes", label: "Requisições recebidas", icon: <FileTextOutlined /> },
          { key: "pagestoque", label: "Consultar estoque", icon: <InboxOutlined /> },
          { key: "alertas", label: "Alertas de estoque", icon: <WarningOutlined /> },
        ];

  return (
    <main className="dashboard-page">
      <header className="dashboard-page__header">
        <div>
          <Typography.Title level={2}>Visão geral</Typography.Title>
          <Typography.Paragraph type="secondary">
            Olá, {userName}. Acompanhe aqui as principais informações do estoque.
          </Typography.Paragraph>
        </div>
        <Button
          icon={<ReloadOutlined />}
          loading={loading}
          onClick={() => void loadDashboard()}
        >
          Atualizar
        </Button>
      </header>

      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          action={
            <Button size="small" onClick={() => void loadDashboard()}>
              Tentar novamente
            </Button>
          }
        />
      )}

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} xl={8}>
          <Card className="dashboard-page__stat">
            <Statistic title="Produtos cadastrados" value={data?.productCount ?? 0} loading={loading} />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={8}>
          <Card className="dashboard-page__stat">
            <Statistic
              title={role === "requester" ? "Minhas requisições pendentes" : "Requisições pendentes"}
              value={data?.pendingRequisitionsCount ?? 0}
              loading={loading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} xl={8}>
          <Card className="dashboard-page__stat">
            <Statistic
              title="Produtos com estoque baixo"
              value={data?.lowStockCount ?? 0}
              loading={loading}
              valueStyle={data?.lowStockCount ? { color: "#d48806" } : undefined}
            />
          </Card>
        </Col>
      </Row>

      <Card
        className="dashboard-page__panel dashboard-page__shortcuts-panel"
        title="Atalhos"
        extra={<Typography.Text type="secondary">Acesso rápido às principais funções</Typography.Text>}
      >
        <div className="dashboard-page__shortcuts">
          {shortcuts.map((shortcut) => (
            <Button
              key={shortcut.key}
              icon={shortcut.icon}
              onClick={() => onNavigate(shortcut.key)}
            >
              {shortcut.label}
            </Button>
          ))}
        </div>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <Card
            className={`dashboard-page__panel dashboard-page__low-stock${data?.lowStockCount ? " dashboard-page__low-stock--alert" : ""}`}
            title={
              <span className="dashboard-page__low-stock-title">
                <WarningFilled />
                <span>Produtos com estoque baixo</span>
                <Tag color={data?.lowStockCount ? "red" : "green"}>
                  {loading
                    ? "Verificando"
                    : data?.lowStockCount
                      ? `${data.lowStockCount} alerta${data.lowStockCount === 1 ? "" : "s"}`
                      : "Tudo certo"}
                </Tag>
              </span>
            }
            extra={
              <Button
                type="link"
                danger={Boolean(data?.lowStockCount)}
                onClick={() => onNavigate("alertas")}
              >
                Ver alertas
              </Button>
            }
          >
            {Boolean(data?.lowStockCount) && (
              <div className="dashboard-page__low-stock-notice" role="status">
                <WarningFilled />
                <span>
                  {data?.lowStockCount} produto
                  {data?.lowStockCount === 1 ? "" : "s"} abaixo do estoque mínimo
                </span>
              </div>
            )}
            <Table
              rowKey="id"
              columns={lowStockColumns}
              dataSource={data?.lowStockMaterials ?? []}
              loading={loading}
              pagination={false}
              size="small"
              scroll={{ x: 480 }}
              locale={{ emptyText: <Empty description="Nenhum produto abaixo do mínimo" /> }}
            />
          </Card>
        </Col>
        {role !== "requester" && (
          <Col xs={24} xl={12}>
            <Card className="dashboard-page__panel" title="Movimentações recentes">
              <Table
                rowKey="id"
                columns={movementColumns}
                dataSource={data?.recentMovements ?? []}
                loading={loading}
                pagination={false}
                size="small"
                scroll={{ x: 560 }}
                locale={{ emptyText: <Empty description="Nenhuma movimentação registrada" /> }}
              />
            </Card>
          </Col>
        )}
      </Row>
    </main>
  );
}
