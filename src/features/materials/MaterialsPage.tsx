import { useEffect, useState } from "react";
import { api } from "../../api";
import "./MaterialsPage.css";

interface Material {
  id: number | string;
  name: string;
  description: string | null;
  unit: string;
  current_stock: number;
  minimum_stock: number;
  active: boolean;
}

interface Movement {
  id: number | string;
  materialId: number | string;
  materialName: string;
  userName: string;
  type: "entry" | "exit" | "adjustment";
  quantity: number;
  notes: string | null;
  occurredAt: string;
}

interface MaterialForm {
  name: string;
  description: string;
  unit: string;
  minimum_stock: number;
}

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [form, setForm] = useState<MaterialForm>({
    name: "",
    description: "",
    unit: "",
    minimum_stock: 0,
  });

  const [selectedId, setSelectedId] = useState("");
  const [movementType, setMovementType] = useState<"entry" | "exit">("entry");
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadMaterials() {
    const data = await api<{ materials: Material[] }>("/materials");
    setMaterials(data.materials);
  }

  async function loadMovements(id: string) {
    if (!id) {
      setMovements([]);
      return;
    }

    const data = await api<{ movements: Movement[] }>(
      `/materials/${id}/movements`,
    );

    setMovements(data.movements);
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
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadMovements(selectedId).catch((err: unknown) => {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar o histórico.",
      );
    });
  }, [selectedId]);

  function clearForm() {
    setForm({
      name: "",
      description: "",
      unit: "",
      minimum_stock: 0,
    });
    setError("");
    setSuccess("");
  }

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim() || !form.unit.trim()) {
      setError("Preencha o nome e a unidade do material.");
      return;
    }

    if (!Number.isSafeInteger(form.minimum_stock) || form.minimum_stock < 0) {
      setError("O estoque mínimo deve ser um inteiro maior ou igual a zero.");
      return;
    }

    setSaving(true);

    try {
      const data = await api<{ material: Material }>("/materials", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          description: form.description.trim(),
          unit: form.unit.trim(),
        }),
      });

      await loadMaterials();

      setForm({
        name: "",
        description: "",
        unit: "",
        minimum_stock: 0,
      });

      setSuccess(`Material "${data.material.name}" cadastrado com sucesso.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível cadastrar o material.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleMovement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!selectedId) {
      setError("Selecione um material.");
      return;
    }

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      setError("Informe uma quantidade inteira maior que zero.");
      return;
    }

    setSaving(true);

    try {
      await api(`/materials/${selectedId}/movements`, {
        method: "POST",
        body: JSON.stringify({
          type: movementType,
          quantity,
          notes: notes.trim(),
        }),
      });

      await loadMaterials();
      await loadMovements(selectedId);

      setQuantity(1);
      setNotes("");
      setSuccess(
        movementType === "entry"
          ? "Entrada registrada e estoque atualizado."
          : "Saída registrada e estoque atualizado.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível registrar a movimentação.",
      );
    } finally {
      setSaving(false);
    }
  }

  const selectedMaterial = materials.find(
    (material) => String(material.id) === selectedId,
  );

  return (
    <main className="materials-page">
      <header className="materials-page__header">
        <h1>Estoque de materiais</h1>
        <p>
          Cadastre materiais, controle entradas e saídas e consulte o histórico.
        </p>
      </header>

      {error && (
        <p
          className="materials-page__message materials-page__message--error"
          role="alert"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          className="materials-page__message materials-page__message--success"
          role="status"
        >
          {success}
        </p>
      )}

      <section className="materials-page__section">
        <h2>Cadastrar material</h2>

        <form className="materials-page__form" onSubmit={handleCreate}>
          <div className="materials-page__field materials-page__field--name">
            <label htmlFor="material-name">Nome *</label>
            <input
              id="material-name"
              required
              maxLength={160}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex.: Papel sulfite A4"
            />
          </div>

          <div className="materials-page__field materials-page__field--unit">
            <label htmlFor="material-unit">Unidade *</label>
            <input
              id="material-unit"
              required
              maxLength={30}
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              placeholder="Ex.: pacote"
            />
          </div>

          <div className="materials-page__field materials-page__field--minimum">
            <label htmlFor="minimum-stock">Estoque mínimo *</label>
            <input
              id="minimum-stock"
              type="number"
              min={0}
              step={1}
              required
              value={form.minimum_stock}
              onChange={(e) =>
                setForm({ ...form, minimum_stock: Number(e.target.value) })
              }
            />
          </div>

          <div className="materials-page__field materials-page__field--full">
            <label htmlFor="material-description">Descrição</label>
            <textarea
              id="material-description"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Descrição opcional"
            />
          </div>

          <div className="materials-page__actions">
            <button
              type="button"
              className="materials-page__button materials-page__button--secondary"
              onClick={clearForm}
              disabled={saving}
            >
              Limpar campos
            </button>

            <button
              className="materials-page__button"
              type="submit"
              disabled={saving}
            >
              {saving ? "Salvando..." : "Cadastrar material"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
