import { useEffect, useState } from "react";
import { api } from "../../api";
import "./EntriesPage.css";

type Material = {
  id: number;
  name: string;
  unit: string;
  active: boolean;
};

export default function MaterialEntriesPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [materialId, setMaterialId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [lotNumber, setLotNumber] = useState("");
  const [expirationDate, setExpirationDate] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadMaterials() {
      try {
        setError("");

        const data = await api<unknown>("/materials");

        const materialList: Material[] = Array.isArray(data)
          ? data
          : data !== null &&
              typeof data === "object" &&
              "materials" in data &&
              Array.isArray(data.materials)
            ? (data.materials as Material[])
            : [];

        const activeMaterials = materialList.filter(
          (material) => material.active,
        );

        setMaterials(activeMaterials);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar os materiais.",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadMaterials();
  }, []);

  const selectedMaterial = materials.find(
    (material) => String(material.id) === materialId,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const parsedQuantity = Number(quantity);

    if (!materialId) {
      setError("Selecione um material.");
      return;
    }

    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      setError("A quantidade deve ser um número inteiro maior que zero.");
      return;
    }

    if (!lotNumber.trim()) {
      setError("Informe o número do lote.");
      return;
    }

    if (!expirationDate) {
      setError("Informe a data de validade.");
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (new Date(`${expirationDate}T00:00:00`) < today) {
      setError("A validade não pode ser uma data passada.");
      return;
    }

    try {
      setSaving(true);

      await api("/materials/entries", {
        method: "POST",
        body: JSON.stringify({
          material_id: Number(materialId),
          quantity: parsedQuantity,
          lot_number: lotNumber.trim(),
          expiration_date: expirationDate,
          notes: notes.trim() || null,
        }),
      });

      setSuccess("Entrada de material registrada com sucesso.");
      setMaterialId("");
      setQuantity("");
      setLotNumber("");
      setExpirationDate("");
      setNotes("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível registrar a entrada.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="material-entries-page">
      <header className="material-entries-page__header">
        <div>
          <h1>Entrada de materiais</h1>
          <p>Registre os materiais recebidos e seus respectivos lotes.</p>
        </div>
      </header>

      <section className="material-entries-page__panel">
        <h2>Dados da entrada</h2>
        <p className="material-entries-page__description">
          Preencha os campos abaixo para adicionar quantidades ao estoque.
        </p>

        {error && (
          <div className="material-entries-page__alert material-entries-page__alert--error">
            {error}
          </div>
        )}

        {success && (
          <div className="material-entries-page__alert material-entries-page__alert--success">
            {success}
          </div>
        )}

        {loading ? (
          <p className="material-entries-page__message">
            Carregando materiais...
          </p>
        ) : materials.length === 0 ? (
          <p className="material-entries-page__message">
            Não existem materiais ativos para registrar uma entrada. Cadastre um
            material primeiro.
          </p>
        ) : (
          <form className="material-entries-page__form" onSubmit={handleSubmit}>
            <div className="material-entries-page__field">
              <label htmlFor="entry-material">Material</label>
              <select
                id="entry-material"
                value={materialId}
                onChange={(event) => setMaterialId(event.target.value)}
                required
              >
                <option value="">Selecione um material</option>
                {materials.map((material) => (
                  <option key={material.id} value={material.id}>
                    {material.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="material-entries-page__field">
              <label htmlFor="entry-quantity">
                Quantidade recebida
                {selectedMaterial ? ` (${selectedMaterial.unit})` : ""}
              </label>
              <input
                id="entry-quantity"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder="Ex.: 50"
                required
              />
            </div>

            <div className="material-entries-page__field">
              <label htmlFor="entry-lot">Número do lote</label>
              <input
                id="entry-lot"
                type="text"
                maxLength={100}
                value={lotNumber}
                onChange={(event) => setLotNumber(event.target.value)}
                placeholder="Ex.: LT-2026-001"
                required
              />
            </div>

            <div className="material-entries-page__field">
              <label htmlFor="entry-expiration">Data de validade</label>
              <input
                id="entry-expiration"
                type="date"
                value={expirationDate}
                onChange={(event) => setExpirationDate(event.target.value)}
                required
              />
            </div>

            <div className="material-entries-page__field material-entries-page__field--full">
              <label htmlFor="entry-notes">Observações (opcional)</label>
              <textarea
                id="entry-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Informações adicionais sobre o recebimento..."
              />
            </div>

            <div className="material-entries-page__actions">
              <button
                type="button"
                className="material-entries-page__cancel"
                disabled={saving}
                onClick={() => {
                  setMaterialId("");
                  setQuantity("");
                  setLotNumber("");
                  setExpirationDate("");
                  setNotes("");
                  setError("");
                  setSuccess("");
                }}
              >
                Limpar campos
              </button>

              <button
                type="submit"
                className="material-entries-page__submit"
                disabled={saving}
              >
                {saving ? "Registrando..." : "Registrar entrada"}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
