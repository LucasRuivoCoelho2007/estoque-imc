import { useEffect, useState } from "react";
import { CheckOutlined, LoadingOutlined } from "@ant-design/icons";
import { api } from "../../api";
import { useLoadingComplete } from "../../hooks/useLoadingComplete";
import "./EntriesPage.css";

type Material = {
  id: number;
  name: string;
  unit_type: "measure" | "size";
  unit: string | null;
  unit_amount: number | null;
  size: string | null;
  perishable: boolean;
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
  const {
    showComplete: showLoadComplete,
    markComplete: markMaterialsLoadComplete,
  } = useLoadingComplete();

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

        setMaterials(materialList.filter((material) => material.active));
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar os materiais.",
        );
      } finally {
        markMaterialsLoadComplete();
        setLoading(false);
      }
    }

    void loadMaterials();
  }, [markMaterialsLoadComplete]);

  const selectedMaterial = materials.find(
    (material) => String(material.id) === materialId,
  );

  function formatMaterial(material: Material) {
    const presentation =
      material.unit_type === "size"
        ? material.size
        : `${Number(material.unit_amount)} ${material.unit}`;

    return `${material.name} (${presentation})`;
  }

  function formatExpirationInput(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  }

  function parseExpirationDate(value: string) {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
    if (!match) return null;

    const [, dayText, monthText, yearText] = match;
    const day = Number(dayText);
    const month = Number(monthText);
    const year = Number(yearText);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }

    return `${yearText}-${monthText}-${dayText}`;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const parsedQuantity = Number(quantity);

    if (!selectedMaterial) {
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

    const parsedExpirationDate = parseExpirationDate(expirationDate);

    if (selectedMaterial.perishable && !expirationDate) {
      setError("Informe a data de validade deste material.");
      return;
    }

    if (selectedMaterial.perishable && expirationDate) {
      if (!parsedExpirationDate) {
        setError("Informe uma data válida no formato dd/mm/aaaa.");
        return;
      }

      const today = new Date();
      const todayIso = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0"),
      ].join("-");

      if (parsedExpirationDate < todayIso) {
        setError("A validade não pode ser uma data passada.");
        return;
      }
    }

    try {
      setSaving(true);

      await api("/materials/entries", {
        method: "POST",
        body: JSON.stringify({
          material_id: Number(materialId),
          quantity: parsedQuantity,
          lot_number: lotNumber.trim(),
          expiration_date: selectedMaterial.perishable
            ? parsedExpirationDate
            : null,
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

  function clearForm() {
    setMaterialId("");
    setQuantity("");
    setLotNumber("");
    setExpirationDate("");
    setNotes("");
    setError("");
    setSuccess("");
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
          A quantidade representa o número de unidades ou embalagens recebidas.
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
            <LoadingOutlined spin /> Carregando materiais...
          </p>
        ) : (
          <>
            {showLoadComplete && (
              <p className="material-entries-page__message">
                <CheckOutlined />
              </p>
            )}
            {materials.length === 0 ? (
              <p className="material-entries-page__message">
                Não existem materiais ativos para registrar uma entrada.
                Cadastre um material primeiro.
              </p>
            ) : (
              <form
                className="material-entries-page__form"
                onSubmit={handleSubmit}
              >
                <div className="material-entries-page__field">
                  <label htmlFor="entry-material">Material</label>
                  <select
                    id="entry-material"
                    value={materialId}
                    onChange={(event) => {
                      setMaterialId(event.target.value);
                      setExpirationDate("");
                    }}
                    required
                  >
                    <option value="">Selecione um material</option>
                    {materials.map((material) => (
                      <option key={material.id} value={material.id}>
                        {formatMaterial(material)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="material-entries-page__field">
                  <label htmlFor="entry-quantity">
                    Quantidade recebida (unidades)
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

                {selectedMaterial?.perishable && (
                  <div className="material-entries-page__field">
                    <label htmlFor="entry-expiration">Data de validade *</label>
                    <input
                      id="entry-expiration"
                      type="text"
                      inputMode="numeric"
                      placeholder="dd/mm/aaaa"
                      maxLength={10}
                      value={expirationDate}
                      onChange={(event) =>
                        setExpirationDate(
                          formatExpirationInput(event.target.value),
                        )
                      }
                      required
                    />
                  </div>
                )}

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
                    onClick={clearForm}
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
          </>
        )}
      </section>
    </main>
  );
}
