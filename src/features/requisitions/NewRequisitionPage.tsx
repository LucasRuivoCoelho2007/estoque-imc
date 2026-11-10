import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  Form,
  InputNumber,
  Select,
  Space,
  Spin,
  Typography,
  message,
} from "antd";
import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { api } from "../../api";

type Material = {
  id: number | string;
  name: string;
  unit: string;
  currentStock: number;
};

type RequestItemInput = { materialId: number | string; quantity: number };
type AvailabilityItem = {
  materialId: string;
  name: string;
  unit: string;
  requestedQuantity: number;
  availableQuantity: number;
};
type CreatedRequisition = { id: string; items: AvailabilityItem[] };

export function NewRequisitionPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [created, setCreated] = useState<CreatedRequisition | null>(null);
  const [form] = Form.useForm<{ items: RequestItemInput[] }>();
  const [messageApi, contextHolder] = message.useMessage();
  const watchedItems = Form.useWatch("items", form) ?? [];

  // Busca os produtos ativos e seus saldos para preencher a requisição.
  const loadMaterials = useCallback(async () => {
    try {
      const result = await api<{ materials: Material[] }>(
        "/requisitions/materials",
      );
      setMaterials(result.materials);
      setLoadError("");
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os produtos.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadMaterials);
  }, [loadMaterials]);

  // Envia os itens ao servidor, que registra a requisição sem movimentar o estoque.
  async function submit(values: { items: RequestItemInput[] }) {
    if (hasShortage) {
      messageApi.error(
        "Reduza a quantidade para não ultrapassar o estoque disponível.",
      );
      return;
    }
    setSubmitting(true);
    setCreated(null);
    try {
      const result = await api<{
        requisition: CreatedRequisition;
        availability: AvailabilityItem[];
      }>("/requisitions", {
        method: "POST",
        body: JSON.stringify({
          items: values.items.map((item) => ({
            materialId: Number(item.materialId),
            quantity: item.quantity,
          })),
        }),
      });

      setCreated(result.requisition);
      form.resetFields();
      form.setFieldsValue({ items: [{ quantity: 1 } as RequestItemInput] });
      if (
        result.availability.some(
          (item) => item.requestedQuantity > item.availableQuantity,
        )
      ) {
        messageApi.warning(
          "Requisição enviada. Confira os saldos disponíveis informados abaixo.",
        );
      } else {
        messageApi.success("Requisição enviada para análise.");
      }
    } catch (error) {
      messageApi.error(
        error instanceof Error
          ? error.message
          : "Não foi possível enviar a requisição.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const materialById = new Map(
    materials.map((material) => [String(material.id), material]),
  );
  const selectedIds = watchedItems
    .map((item) => String(item?.materialId ?? ""))
    .filter(Boolean);
  const hasShortage = watchedItems.some((item) => {
    const material = materialById.get(String(item?.materialId ?? ""));
    return material && Number(item?.quantity) > material.currentStock;
  });

  return (
    <section style={{ padding: 24, maxWidth: 1000 }}>
      {contextHolder}
      <Typography.Title level={2}>Nova requisição</Typography.Title>
      <Typography.Paragraph type="secondary">
        Escolha os produtos e as quantidades que deseja solicitar. A requisição
        será encaminhada ao almoxarifado para análise.
      </Typography.Paragraph>
      {loadError && (
        <Alert
          type="error"
          showIcon
          message={loadError}
          style={{ marginBottom: 16 }}
        />
      )}
      {created && (
        <Alert
          type={
            created.items.some(
              (item) => item.requestedQuantity > item.availableQuantity,
            )
              ? "warning"
              : "success"
          }
          showIcon
          message={`Requisição ${created.id} enviada para análise`}
          description={
            <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
              {created.items.map((item) => (
                <li key={item.materialId}>
                  {item.name}: solicitado {item.requestedQuantity} {item.unit};
                  disponível no envio {item.availableQuantity} {item.unit}.
                </li>
              ))}
            </ul>
          }
          style={{ marginBottom: 16 }}
        />
      )}
      {loading ? (
        <Spin />
      ) : materials.length === 0 ? (
        <Alert
          type="info"
          showIcon
          message="Nenhum produto ativo está cadastrado para requisição."
        />
      ) : (
        <Form
          form={form}
          layout="vertical"
          initialValues={{ items: [{ quantity: 1 }] }}
          onFinish={(values) => void submit(values)}
        >
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field) => {
                  const currentMaterialId = String(
                    watchedItems[field.name]?.materialId ?? "",
                  );
                  const material = materialById.get(currentMaterialId);
                  const quantity = Number(
                    watchedItems[field.name]?.quantity ?? 0,
                  );
                  const alreadySelected = selectedIds.filter(
                    (id) => id !== currentMaterialId,
                  );

                  return (
                    <div
                      key={field.key}
                      style={{
                        display: "flex",
                        gap: 12,
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                        marginBottom: 8,
                      }}
                    >
                      <Form.Item
                        label="Produto"
                        name={[field.name, "materialId"]}
                        rules={[
                          { required: true, message: "Selecione um produto." },
                        ]}
                        style={{ flex: "1 1 320px", minWidth: 240 }}
                      >
                        <Select
                          showSearch
                          optionFilterProp="label"
                          placeholder="Selecione um produto"
                          options={materials
                            .filter(
                              (option) =>
                                !alreadySelected.includes(
                                  String(option.id),
                                ),
                            )
                            .map((option) => ({
                              value: String(option.id),
                              label: `${option.name} · ${option.unit}`,
                            }))}
                        />
                      </Form.Item>
                      <Form.Item
                        label="Quantidade"
                        name={[field.name, "quantity"]}
                        rules={[
                          { required: true, message: "Informe a quantidade." },
                        ]}
                        style={{ width: 160 }}
                      >
                        <InputNumber
                          min={1}
                          max={2147483647}
                          precision={0}
                          style={{ width: "100%" }}
                        />
                      </Form.Item>
                      <div
                        style={{
                          minWidth: 180,
                          paddingTop: 30,
                          color:
                            material && quantity > material.currentStock
                              ? "#cf1322"
                              : undefined,
                        }}
                      >
                        {material
                          ? `Disponível agora: ${material.currentStock} ${material.unit}`
                          : "Selecione um produto"}
                      </div>
                      <Button
                        danger
                        type="text"
                        aria-label="Remover produto"
                        icon={<MinusCircleOutlined />}
                        onClick={() => remove(field.name)}
                        disabled={fields.length === 1}
                        style={{ marginTop: 30 }}
                      />
                    </div>
                  );
                })}
                <Button
                  type="dashed"
                  onClick={() => add({ quantity: 1 })}
                  icon={<PlusOutlined />}
                  style={{ marginBottom: 20 }}
                >
                  Adicionar produto
                </Button>
              </>
            )}
          </Form.List>
          {hasShortage && (
            <Alert
              type="warning"
              showIcon
              message="A quantidade solicitada supera o saldo disponível."
              description="Reduza a quantidade para habilitar o envio da requisição."
              style={{ marginBottom: 16 }}
            />
          )}
          <Space>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              disabled={submitting || hasShortage}
            >
              Enviar requisição
            </Button>
          </Space>
        </Form>
      )}
    </section>
  );
}
