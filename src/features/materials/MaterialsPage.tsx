import { useEffect, useState } from "react";
import { CheckOutlined, LoadingOutlined } from "@ant-design/icons";
import { api } from "../../api";
import { useLoadingComplete } from "../../hooks/useLoadingComplete";
import "./MaterialsPage.css";

type UnitType = "measure" | "size";

interface Material {
  id: number | string;
  name: string;
  description: string | null;
  unit_type: UnitType;
  unit: string | null;
  unit_amount: number | null;
  size: string | null;
  perishable: boolean;
  current_stock: number;
  minimum_stock: number;
  active: boolean;
}

interface MaterialForm {
  name: string;
  description: string;
  unit_type: UnitType;
  unit: string;
  unit_amount: string;
  size: string;
  perishable: boolean;
  minimum_stock: number;
}

const initialForm: MaterialForm = {
  name: "",
  description: "",
  unit_type: "measure",
  unit: "ml",
  unit_amount: "",
  size: "M",
  perishable: false,
  minimum_stock: 0,
};

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [form, setForm] = useState<MaterialForm>(initialForm);
  const [editingMaterialId, setEditingMaterialId] = useState<
    number | string | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const {
    showComplete: showLoadComplete,
    markComplete: markMaterialsLoadComplete,
  } = useLoadingComplete();

  async function loadMaterials() {
    const data = await api<{ materials: Material[] }>("/materials");
    setMaterials(data.materials);
  }

  useEffect(() => {
    loadMaterials()
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar os materiais.",
        );
      })
      .finally(() => {
        markMaterialsLoadComplete();
        setLoading(false);
      });
  }, [markMaterialsLoadComplete]);

  function clearForm() {
    setForm(initialForm);
    setEditingMaterialId(null);
    setError("");
    setSuccess("");
  }

  function startEditing(material: Material) {
    setEditingMaterialId(material.id);
    setForm({
      name: material.name,
      description: material.description ?? "",
      unit_type: material.unit_type,
      unit: material.unit ?? "ml",
      unit_amount:
        material.unit_amount === null ? "" : String(material.unit_amount),
      size: material.size ?? "M",
      perishable: material.perishable,
      minimum_stock: material.minimum_stock,
    });
    setError("");
    setSuccess("");
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Informe o nome do material.");
      return;
    }

    if (!Number.isSafeInteger(form.minimum_stock) || form.minimum_stock < 0) {
      setError("O estoque mínimo deve ser um inteiro maior ou igual a zero.");
      return;
    }

    const unitAmount = Number(form.unit_amount);

    if (
      form.unit_type === "measure" &&
      (!form.unit_amount.trim() ||
        !Number.isFinite(unitAmount) ||
        unitAmount <= 0)
    ) {
      setError("Informe um conteúdo válido maior que zero.");
      return;
    }

    if (form.unit_type === "size" && !form.size) {
      setError("Selecione o tamanho do material.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      unit_type: form.unit_type,
      unit: form.unit_type === "measure" ? form.unit : null,
      unit_amount: form.unit_type === "measure" ? unitAmount : null,
      size: form.unit_type === "size" ? form.size : null,
      perishable: form.perishable,
      minimum_stock: form.minimum_stock,
    };

    setSaving(true);

    try {
      const data = await api<{ material: Material }>(
        editingMaterialId === null
          ? "/materials"
          : `/materials/${editingMaterialId}`,
        {
          method: editingMaterialId === null ? "POST" : "PATCH",
          body: JSON.stringify(payload),
        },
      );

      await loadMaterials();
      setForm(initialForm);
      setEditingMaterialId(null);
      setSuccess(
        editingMaterialId === null
          ? `Material "${data.material.name}" cadastrado com sucesso.`
          : `Material "${data.material.name}" atualizado com sucesso.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : editingMaterialId === null
            ? "Não foi possível cadastrar o material."
            : "Não foi possível atualizar o material.",
      );
    } finally {
      setSaving(false);
    }
  }

  function formatPresentation(material: Material) {
    if (material.unit_type === "size") {
      return material.size ?? "";
    }

    return `${Number(material.unit_amount)} ${material.unit ?? ""}`;
  }

  return (
    <main className="materials-page">
      <header className="materials-page__header">
        <h1>Cadastro de materiais</h1>
        <p>Cadastre os materiais e defina suas características.</p>
      </header>

      {error && (
        <p className="materials-page__message materials-page__message--error">
          {error}
        </p>
      )}

      {success && (
        <p className="materials-page__message materials-page__message--success">
          {success}
        </p>
      )}

      <section className="materials-page__section">
        <h2>
          {editingMaterialId === null ? "Cadastrar material" : "Editar material"}
        </h2>

        <form className="materials-page__form" onSubmit={handleSave}>
          <div className="materials-page__field materials-page__field--full">
            <label htmlFor="material-name">Nome *</label>
            <input
              id="material-name"
              required
              maxLength={160}
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="Ex.: Leite"
            />
          </div>

          <div className="materials-page__field materials-page__field--full">
            <span className="materials-page__label">
              Classificação do material *
            </span>

            <div className="materials-page__radio-group">
              <label className="materials-page__radio-option">
                <input
                  type="radio"
                  name="unit-type"
                  value="measure"
                  checked={form.unit_type === "measure"}
                  onChange={() => setForm({ ...form, unit_type: "measure" })}
                />
                Unidade de medida
              </label>

              <label className="materials-page__radio-option">
                <input
                  type="radio"
                  name="unit-type"
                  value="size"
                  checked={form.unit_type === "size"}
                  onChange={() => setForm({ ...form, unit_type: "size" })}
                />
                Tamanho
              </label>
            </div>
          </div>

          {form.unit_type === "measure" ? (
            <>
              <div className="materials-page__field">
                <label htmlFor="material-amount">Conteúdo *</label>
                <input
                  id="material-amount"
                  type="number"
                  min="0.001"
                  step="any"
                  required
                  value={form.unit_amount}
                  onChange={(event) =>
                    setForm({ ...form, unit_amount: event.target.value })
                  }
                  placeholder="Ex.: 500"
                />
              </div>

              <div className="materials-page__field">
                <label htmlFor="material-unit">Unidade *</label>
                <select
                  id="material-unit"
                  value={form.unit}
                  onChange={(event) =>
                    setForm({ ...form, unit: event.target.value })
                  }
                >
                  <option value="ml">ml</option>
                  <option value="L">L</option>
                  <option value="g">g</option>
                  <option value="kg">kg</option>
                </select>
              </div>
            </>
          ) : (
            <div className="materials-page__field">
              <label htmlFor="material-size">Tamanho *</label>
              <select
                id="material-size"
                value={form.size}
                onChange={(event) =>
                  setForm({ ...form, size: event.target.value })
                }
              >
                <option value="P">P</option>
                <option value="M">M</option>
                <option value="G">G</option>
                <option value="GG">GG</option>
                <option value="XG">XG</option>
                <option value="XXG">XXG</option>
              </select>
            </div>
          )}

          <div className="materials-page__field">
            <label htmlFor="minimum-stock">Estoque mínimo *</label>
            <input
              id="minimum-stock"
              type="number"
              min="0"
              step="1"
              required
              value={form.minimum_stock}
              onChange={(event) =>
                setForm({
                  ...form,
                  minimum_stock: Number(event.target.value),
                })
              }
            />
          </div>

          <div className="materials-page__field materials-page__field--full">
            <label htmlFor="material-description">Descrição</label>
            <textarea
              id="material-description"
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              placeholder="Descrição opcional"
            />
          </div>

          <div className="materials-page__field materials-page__field--full">
            <label className="materials-page__checkbox">
              <input
                type="checkbox"
                checked={form.perishable}
                onChange={(event) =>
                  setForm({ ...form, perishable: event.target.checked })
                }
              />
              Material perecível
            </label>
            <small>
              Marque esta opção se o material possuir data de validade.
            </small>
          </div>

          {form.unit_type === "measure" && form.unit_amount && (
            <p className="materials-page__preview">
              Apresentação: {form.name || "Material"} ({form.unit_amount}{" "}
              {form.unit})
            </p>
          )}

          {form.unit_type === "size" && (
            <p className="materials-page__preview">
              Apresentação: {form.name || "Material"} ({form.size})
            </p>
          )}

          <div className="materials-page__actions">
            <button
              type="button"
              className="materials-page__button materials-page__button--secondary"
              onClick={clearForm}
              disabled={saving}
            >
              {editingMaterialId === null ? "Limpar campos" : "Cancelar edição"}
            </button>

            <button
              className="materials-page__button"
              type="submit"
              disabled={saving}
            >
              {saving
                ? "Salvando..."
                : editingMaterialId === null
                  ? "Cadastrar material"
                  : "Salvar alterações"}
            </button>
          </div>
        </form>
      </section>

      <section className="materials-page__section">
        <h2>Materiais cadastrados</h2>

        {loading ? (
          <p>
            <LoadingOutlined spin /> Carregando materiais...
          </p>
        ) : (
          <>
            {showLoadComplete && (
              <p>
                <CheckOutlined />
              </p>
            )}
            {materials.length === 0 ? (
              <p>Nenhum material cadastrado.</p>
            ) : (
              <div className="materials-page__list">
                {materials.map((material) => (
                  <div className="materials-page__item" key={material.id}>
                    <div>
                      <strong>{material.name}</strong>
                      <span>
                        {formatPresentation(material)}
                        {material.perishable ? " · Perecível" : ""}
                      </span>
                      {material.description && (
                        <span>{material.description}</span>
                      )}
                    </div>
                    <div className="materials-page__item-actions">
                      <span>Estoque: {material.current_stock}</span>
                      <button
                        type="button"
                        className="materials-page__button materials-page__button--secondary"
                        onClick={() => startEditing(material)}
                        disabled={saving}
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
