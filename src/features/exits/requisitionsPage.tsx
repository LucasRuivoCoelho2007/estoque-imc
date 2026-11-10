import { useEffect, useState } from "react";
import { CheckOutlined, LoadingOutlined } from "@ant-design/icons";
import { api } from "../../api";
import { useLoadingComplete } from "../../hooks/useLoadingComplete";
import "./RequisitionsPage.css";

interface Material {
  id: number | string;
  name: string;
  unit: string;
  current_stock: number;
  active: boolean;
}

interface RequisitionItem {
  material_id: number | string;
  material_name: string;
  unit: string;
  quantity: number;
}

interface Requisition {
  id: number | string;
  status: "pending" | "approved" | "rejected" | "fulfilled" | "cancelled";
  notes: string | null;
  created_at: string;
  requester_name?: string;
  department_name?: string;
  items: RequisitionItem[];
}

interface FormItem {
  material_id: string;
  quantity: string;
}

const statusLabels: Record<Requisition["status"], string> = {
  pending: "Pendente",
  approved: "Aprovada",
  rejected: "Rejeitada",
  fulfilled: "Atendida",
  cancelled: "Cancelada",
};

export default function RequisitionsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);

  const [items, setItems] = useState<FormItem[]>([
    { material_id: "", quantity: "1" },
  ]);
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const {
    showComplete: showLoadComplete,
    markComplete: markRequisitionsLoadComplete,
  } = useLoadingComplete();

  async function loadData() {
    const [materialsData, requisitionsData] = await Promise.all([
      api<{ materials: Material[] }>("/materials"),
      api<{ requisitions: Requisition[] }>("/requisitions"),
    ]);

    setMaterials(materialsData.materials.filter((material) => material.active));
    setRequisitions(requisitionsData.requisitions);
  }

  useEffect(() => {
    loadData()
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar as requisições.",
        );
      })
      .finally(() => {
        markRequisitionsLoadComplete();
        setLoading(false);
      });
  }, [markRequisitionsLoadComplete]);

  function updateItem(index: number, field: keyof FormItem, value: string) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function addItem() {
    setItems((current) => [...current, { material_id: "", quantity: "1" }]);
  }

  function removeItem(index: number) {
    setItems((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  function getSelectedMaterial(materialId: string) {
    return materials.find((material) => String(material.id) === materialId);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (items.length === 0) {
      setError("Adicione pelo menos um material à requisição.");
      return;
    }

    const parsedItems = items.map((item) => ({
      material_id: Number(item.material_id),
      quantity: Number(item.quantity),
    }));

    if (parsedItems.some((item) => !item.material_id)) {
      setError("Selecione um material em todos os campos.");
      return;
    }

    if (
      parsedItems.some(
        (item) => !Number.isSafeInteger(item.quantity) || item.quantity <= 0,
      )
    ) {
      setError(
        "Todas as quantidades devem ser números inteiros maiores que zero.",
      );
      return;
    }

    const materialIds = parsedItems.map((item) => item.material_id);

    if (new Set(materialIds).size !== materialIds.length) {
      setError("Não é possível adicionar o mesmo material mais de uma vez.");
      return;
    }

    setSaving(true);

    try {
      await api("/requisitions", {
        method: "POST",
        body: JSON.stringify({
          items: parsedItems,
          notes: notes.trim() || null,
        }),
      });

      await loadData();

      setItems([{ material_id: "", quantity: "1" }]);
      setNotes("");
      setSuccess("Requisição enviada com sucesso.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar a requisição.",
      );
    } finally {
      setSaving(false);
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main className="requisitions-page">
      <header className="requisitions-page__header">
        <div>
          <h1>Requisições de retirada</h1>
          <p>
            Solicite materiais ao estoque e acompanhe o andamento das suas
            requisições.
          </p>
        </div>
      </header>

      {error && (
        <div className="requisitions-page__message requisitions-page__message--error">
          {error}
        </div>
      )}

      {success && (
        <div className="requisitions-page__message requisitions-page__message--success">
          {success}
        </div>
      )}

      <section className="requisitions-page__section">
        <div className="requisitions-page__section-header">
          <div>
            <h2>Nova requisição</h2>
            <p>Adicione os materiais e informe as quantidades desejadas.</p>
          </div>
        </div>

        {loading ? (
          <p className="requisitions-page__empty">
            <LoadingOutlined spin /> Carregando informações...
          </p>
        ) : (
          <>
            {showLoadComplete && (
              <p className="requisitions-page__empty">
                <CheckOutlined />
              </p>
            )}
            {materials.length === 0 ? (
              <p className="requisitions-page__empty">
                Não existem materiais ativos cadastrados.
              </p>
            ) : (
              <form className="requisitions-page__form" onSubmit={handleSubmit}>
                <div className="requisitions-page__items">
                  {items.map((item, index) => {
                    const selectedMaterial = getSelectedMaterial(
                      item.material_id,
                    );

                    return (
                      <div className="requisitions-page__item" key={index}>
                        <div className="requisitions-page__field requisitions-page__field--material">
                          <label htmlFor={`material-${index}`}>
                            Material *
                          </label>

                          <select
                            id={`material-${index}`}
                            value={item.material_id}
                            onChange={(event) =>
                              updateItem(
                                index,
                                "material_id",
                                event.target.value,
                              )
                            }
                            required
                          >
                            <option value="">Selecione um material</option>

                            {materials.map((material) => (
                              <option
                                key={material.id}
                                value={material.id}
                                disabled={items.some(
                                  (otherItem, otherIndex) =>
                                    otherIndex !== index &&
                                    otherItem.material_id ===
                                      String(material.id),
                                )}
                              >
                                {material.name}
                              </option>
                            ))}
                          </select>

                          {selectedMaterial && (
                            <span className="requisitions-page__stock">
                              Disponível: {selectedMaterial.current_stock}{" "}
                              {selectedMaterial.unit}
                            </span>
                          )}
                        </div>

                        <div className="requisitions-page__field requisitions-page__field--quantity">
                          <label htmlFor={`quantity-${index}`}>
                            Quantidade *
                          </label>

                          <input
                            id={`quantity-${index}`}
                            type="number"
                            min="1"
                            step="1"
                            value={item.quantity}
                            onChange={(event) =>
                              updateItem(
                                index,
                                "quantity",
                                event.target.value,
                              )
                            }
                            required
                          />
                        </div>

                        <button
                          type="button"
                          className="requisitions-page__remove"
                          onClick={() => removeItem(index)}
                          disabled={items.length === 1}
                          title="Remover material"
                          aria-label="Remover material"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="requisitions-page__add"
                  onClick={addItem}
                >
                  + Adicionar outro material
                </button>

                <div className="requisitions-page__field requisitions-page__field--notes">
                  <label htmlFor="requisition-notes">Observações</label>
                  <textarea
                    id="requisition-notes"
                    rows={3}
                    maxLength={1000}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Informe alguma justificativa ou observação sobre a retirada..."
                  />
                </div>

                <div className="requisitions-page__actions">
                  <button
                    type="submit"
                    className="requisitions-page__submit"
                    disabled={saving}
                  >
                    {saving ? "Enviando..." : "Enviar requisição"}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </section>

      <section className="requisitions-page__section">
        <div className="requisitions-page__section-header">
          <div>
            <h2>Minhas requisições</h2>
            <p>
              Consulte as solicitações realizadas e seus respectivos status.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="requisitions-page__empty">
            <LoadingOutlined spin /> Carregando requisições...
          </p>
        ) : (
          <>
            {showLoadComplete && (
              <p className="requisitions-page__empty">
                <CheckOutlined />
              </p>
            )}
            {requisitions.length === 0 ? (
              <p className="requisitions-page__empty">
                Você ainda não realizou nenhuma requisição.
              </p>
            ) : (
              <div className="requisitions-page__list">
                {requisitions.map((requisition) => (
                  <article
                    className="requisitions-page__card"
                    key={requisition.id}
                  >
                    <div className="requisitions-page__card-header">
                      <div>
                        <span className="requisitions-page__number">
                          Requisição #{requisition.id}
                        </span>
                        <span className="requisitions-page__date">
                          {formatDate(requisition.created_at)}
                        </span>
                      </div>

                      <span
                        className={`requisitions-page__status requisitions-page__status--${requisition.status}`}
                      >
                        {statusLabels[requisition.status] ??
                          requisition.status}
                      </span>
                    </div>

                    <div className="requisitions-page__requested-items">
                      {requisition.items?.map((item, index) => (
                        <div
                          className="requisitions-page__requested-item"
                          key={`${requisition.id}-${item.material_id}-${index}`}
                        >
                          <span>{item.material_name}</span>
                          <strong>
                            {item.quantity} {item.unit}
                          </strong>
                        </div>
                      ))}
                    </div>

                    {requisition.notes && (
                      <p className="requisitions-page__notes">
                        <strong>Observações:</strong> {requisition.notes}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
