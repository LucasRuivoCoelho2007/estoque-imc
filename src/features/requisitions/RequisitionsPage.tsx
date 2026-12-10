import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  Input,
  InputNumber,
  Modal,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import {
  ApiError,
  api,
  SIDEBAR_NOTIFICATIONS_CHANGED_EVENT,
} from "../../api";

type RequisitionItem = {
  materialId: string;
  name: string;
  unit: string;
  quantity: number;
  approvedQuantity: number;
};

type Requisition = {
  id: string;
  status: string;
  createdAt: string;
  requesterName: string;
  departmentName: string | null;
  notes: string | null;
  items: RequisitionItem[];
};

// Compartilha a tabela detalhada entre a consulta pessoal e a do almoxarifado.
function RequisitionList({
  endpoint,
  title,
  emptyText,
  showRequester,
  canReview = false,
}: {
  endpoint: string;
  title: string;
  emptyText: string;
  showRequester: boolean;
  canReview?: boolean;
}) {
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [approvedQuantities, setApprovedQuantities] = useState<
    Record<string, Record<string, number>>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [comments, setComments] = useState<Record<string, string>>({});
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [messageApi, contextHolder] = message.useMessage();

  const loadRequisitions = useCallback(async () => {
    try {
      const result = await api<{ requisitions: Requisition[] }>(endpoint);
      setRequisitions(result.requisitions);
      setApprovedQuantities((current) => {
        const next = { ...current };
        for (const request of result.requisitions) {
          if (request.status === "pending" && !next[request.id]) {
            next[request.id] = Object.fromEntries(
              request.items.map((item) => [item.materialId, item.quantity]),
            );
          }
        }
        return next;
      });
      setError("");
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 401)
        return;
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível carregar as requisições.",
      );
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  const reviewRequisition = (
    request: Requisition,
    decision: "approved" | "rejected",
  ) => {
    const approving = decision === "approved";
    const itemsToApprove = approving
      ? request.items.map((item) => ({
          materialId: item.materialId,
          quantity:
            approvedQuantities[request.id]?.[item.materialId] ?? item.quantity,
        }))
      : undefined;
    Modal.confirm({
      centered: true,
      title: approving ? "Confirmar aprovação dos itens" : "Confirmar negação",
      content: approving
        ? `Deseja aprovar as quantidades informadas para a requisição ${request.id}? Itens com quantidade zero não serão aprovados.`
        : `Deseja negar a requisição ${request.id}?`,
      okText: approving ? "Aprovar quantidades" : "Negar",
      cancelText: "Cancelar",
      okButtonProps: { danger: !approving },
      transitionName: "ant-fade",
      maskTransitionName: "ant-fade",
      onOk: async () => {
        setReviewingId(request.id);
        setError("");
        try {
          const result = await api<{ status: string }>(
            `/requisitions/${request.id}/review`,
            {
              method: "POST",
              body: JSON.stringify({
                status: decision,
                comment: comments[request.id] ?? "",
                ...(itemsToApprove ? { approvedItems: itemsToApprove } : {}),
              }),
            },
          );
          window.dispatchEvent(
            new CustomEvent(SIDEBAR_NOTIFICATIONS_CHANGED_EVENT, {
              detail: { pendingRequisitionDelta: -1 },
            }),
          );
          await loadRequisitions();
          messageApi.success(
            result.status === "partially_approved"
              ? "Requisição parcialmente aprovada."
              : approving
                ? "Requisição aprovada."
                : "Requisição negada.",
          );
        } catch (requestError) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Não foi possível revisar a requisição.",
          );
        } finally {
          setReviewingId(null);
        }
      },
    });
  };

  useEffect(() => {
    void Promise.resolve().then(loadRequisitions);
  }, [loadRequisitions]);

  const columns = [
    {
      title: "Nº",
      dataIndex: "id",
      key: "id",
      render: (id: string) => id,
    },
    ...(showRequester
      ? [
          {
            title: "Solicitante",
            dataIndex: "requesterName",
            key: "requesterName",
          },
        ]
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
      render: (status: string) => {
        const statusLabels: Record<string, string> = {
          pending: "Pendente de análise",
          approved: "Aprovada",
          partially_approved: "Parcialmente aprovada",
          rejected: "Negada",
          fulfilled: "Atendida",
          cancelled: "Cancelada",
        };
        const statusColors: Record<string, string> = {
          pending: "gold",
          approved: "green",
          partially_approved: "gold",
          rejected: "red",
        };
        return (
          <Tag color={statusColors[status] ?? "default"}>
            {statusLabels[status] ?? status}
          </Tag>
        );
      },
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
      {contextHolder}
      <Table
        rowKey="id"
        columns={columns}
        dataSource={requisitions}
        loading={loading}
        locale={{ emptyText }}
        scroll={{ x: showRequester ? 760 : 640 }}
        expandable={{
          columnWidth: 180,
          expandRowByClick: showRequester,
          expandIcon: ({ expanded, onExpand, record, prefixCls }) => (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                whiteSpace: "nowrap",
              }}
            >
              <button
                type="button"
                className={`${prefixCls}-row-expand-icon ${prefixCls}-row-expand-icon-${expanded ? "expanded" : "collapsed"}`}
                aria-label={expanded ? "Ocultar requisição" : "Exibir requisição"}
                onClick={(event) => onExpand(record, event)}
              />
              <span>{expanded ? "Ocultar requisição" : "Exibir requisição"}</span>
            </span>
          ),
          expandedRowRender: (request: Requisition) => (
            <div>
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
                  ...(canReview && request.status === "pending"
                    ? [
                        {
                          title: "Quantidade a aprovar",
                          key: "approvedQuantity",
                          render: (_: unknown, item: RequisitionItem) => (
                            <InputNumber
                              aria-label={`Quantidade a aprovar de ${item.name}`}
                              min={0}
                              max={item.quantity}
                              precision={0}
                              value={
                                approvedQuantities[request.id]?.[item.materialId] ??
                                item.quantity
                              }
                              onChange={(value) =>
                                setApprovedQuantities((current) => ({
                                  ...current,
                                  [request.id]: {
                                    ...(current[request.id] ?? {}),
                                    [item.materialId]: Math.min(
                                      item.quantity,
                                      Math.max(0, Math.trunc(value ?? 0)),
                                    ),
                                  },
                                }))
                              }
                            />
                          ),
                        },
                      ]
                    : request.status !== "pending"
                      ? [
                          {
                            title: "Quantidade aprovada",
                            dataIndex: "approvedQuantity",
                            key: "approvedQuantity",
                            render: (quantity: number, item: RequisitionItem) =>
                              quantity > 0
                                ? `${quantity} ${item.unit}`
                                : "Não aprovada",
                          },
                        ]
                      : []),
                ]}
                scroll={{ x: 400 }}
              />
              {request.notes && (
                <Typography.Paragraph
                  type="secondary"
                  style={{ marginTop: 12 }}
                >
                  Comentário do responsável: {request.notes}
                </Typography.Paragraph>
              )}
              {canReview && request.status === "pending" && (
                <div style={{ marginTop: 16 }}>
                  <Typography.Text strong>Comentário</Typography.Text>
                  <Input.TextArea
                    aria-label={`Comentário da requisição ${request.id}`}
                    value={comments[request.id] ?? ""}
                    maxLength={2000}
                    showCount
                    rows={3}
                    placeholder="Adicione um comentário (opcional)"
                    onChange={(event) =>
                      setComments((current) => ({
                        ...current,
                        [request.id]: event.target.value,
                      }))
                    }
                  />
                  <Space style={{ marginTop: 12 }}>
                    <Button
                      type="primary"
                      loading={reviewingId === request.id}
                      disabled={
                        reviewingId !== null && reviewingId !== request.id
                      }
                      onClick={() => reviewRequisition(request, "approved")}
                    >
                      Aprovar quantidades
                    </Button>
                    <Button
                      danger
                      loading={reviewingId === request.id}
                      disabled={
                        reviewingId !== null && reviewingId !== request.id
                      }
                      onClick={() => reviewRequisition(request, "rejected")}
                    >
                      Negar
                    </Button>
                  </Space>
                </div>
              )}
            </div>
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

export function IncomingRequisitionsPage({
  canReview = false,
}: {
  canReview?: boolean;
}) {
  return (
    <RequisitionList
      endpoint="/requisitions"
      title="Requisições recebidas"
      emptyText="Ainda não há requisições recebidas."
      showRequester
      canReview={canReview}
    />
  );
}
