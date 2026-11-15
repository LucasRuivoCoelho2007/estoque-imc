import { useEffect, useState } from "react";
import { CheckOutlined, LoadingOutlined } from "@ant-design/icons";
import { api } from "../../api";
import { useLoadingComplete } from "../../hooks/useLoadingComplete";
import "./StockPage.css";

type Material = {
  id: number;
  name: string;
  description?: string | null;
  unit_type: "measure" | "size";
  unit: string | null;
  unit_amount: number | null;
  size: string | null;
  current_stock: number;
  minimum_stock: number;
  active: boolean;
};

type MaterialLot = {
  id: number;
  material_id?: number;
  lot_number: string;
  expiration_date: string | null;
  current_quantity: number;
};

export default function StockPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(
    null,
  );
  const [lots, setLots] = useState<MaterialLot[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingLots, setLoadingLots] = useState(false);
  const [error, setError] = useState("");
  const {
    showComplete: showLoadComplete,
    markComplete: markMaterialsLoadComplete,
  } = useLoadingComplete();
  const {
    showComplete: showLotsLoadComplete,
    markComplete: markLotsLoadComplete,
  } = useLoadingComplete();

  async function loadMaterials() {
    try {
      setLoading(true);
      setError("");

      const data = await api<unknown>("/materials");

      console.log("Resposta da API /materials:", data);

      setMaterials(
        Array.isArray(data)
          ? data
          : Array.isArray((data as { materials?: unknown }).materials)
            ? (data as { materials: Material[] }).materials
            : [],
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar o estoque.",
      );
    } finally {
      markMaterialsLoadComplete();
      setLoading(false);
    }
  }

  async function openLots(material: Material) {
    setSelectedMaterial(material);
    setLots([]);
    setLoadingLots(true);
    setError("");

    try {
      const data = await api<MaterialLot[]>(`/materials/${material.id}/lots`);

      const orderedLots = [...data].sort((a, b) =>
        (a.expiration_date ?? "9999-12-31").localeCompare(
          b.expiration_date ?? "9999-12-31",
        ),
      );

      setLots(orderedLots);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os lotes deste material.",
      );
    } finally {
      markLotsLoadComplete();
      setLoadingLots(false);
    }
  }

  useEffect(() => {
    void loadMaterials();
  }, []);

  const filteredMaterials = materials.filter((material) =>
    material.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  function formatDate(date: string | null) {
    if (!date) return "Não informada";

    const [year, month, day] = date.slice(0, 10).split("-");
    return `${day}/${month}/${year}`;
  }

  function formatPresentation(material: Material) {
    if (material.unit_type === "size") {
      return material.size ?? "";
    }

    return `${Number(material.unit_amount)} ${material.unit ?? ""}`;
  }

  function isExpired(date: string | null) {
    if (!date) return false;

    return date.slice(0, 10) < getTodayIso();
  }

  function isExpiringSoon(date: string | null) {
    if (!date || isExpired(date)) return false;

    const expirationTime = Date.parse(`${date.slice(0, 10)}T00:00:00Z`);
    const todayTime = Date.parse(`${getTodayIso()}T00:00:00Z`);
    const daysUntilExpiration = (expirationTime - todayTime) / 86_400_000;

    return daysUntilExpiration <= 7;
  }

  function getTodayIso() {
    const today = new Date();
    return [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
  }

  return (
    <main className="stock-page">
      <header className="stock-page__header">
        <div>
          <h1>Estoque</h1>
          <p>
            Consulte as quantidades disponíveis e acompanhe os lotes e suas
            datas de validade.
          </p>
        </div>

        <button
          type="button"
          className="stock-page__button stock-page__button--secondary"
          onClick={() => void loadMaterials()}
          disabled={loading}
        >
          Atualizar
        </button>
      </header>

      {error && (
        <div className="stock-page__error" role="alert">
          {error}
        </div>
      )}

      <section className="stock-page__panel">
        <div className="stock-page__search">
          <label htmlFor="stock-search">Pesquisar material</label>
          <input
            id="stock-search"
            type="search"
            placeholder="Digite o nome do material..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {loading ? (
          <p className="stock-page__message">
            <LoadingOutlined spin /> Carregando estoque...
          </p>
        ) : (
          <>
            {showLoadComplete && (
              <p className="stock-page__message">
                <CheckOutlined />
              </p>
            )}
            {filteredMaterials.length === 0 ? (
              <p className="stock-page__message">Nenhum material encontrado.</p>
            ) : (
              <div className="stock-page__table-wrapper">
                <table className="stock-page__table">
                  <thead>
                    <tr>
                      <th>Material</th>
                      <th>Apresentação</th>
                      <th>Quantidade atual</th>
                      <th>Estoque mínimo</th>
                      <th>Situação</th>
                      <th>Lotes</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredMaterials.map((material) => (
                      <tr key={material.id}>
                        <td>
                          <strong>{material.name}</strong>
                          {material.description && (
                            <small>{material.description}</small>
                          )}
                        </td>

                        <td>{formatPresentation(material)}</td>
                        <td>{material.current_stock}</td>
                        <td>{material.minimum_stock}</td>

                        <td>
                          {!material.active ? (
                            <span className="stock-page__status stock-page__status--inactive">
                              Inativo
                            </span>
                          ) : material.current_stock <=
                            material.minimum_stock ? (
                            <span className="stock-page__status stock-page__status--low">
                              Estoque baixo
                            </span>
                          ) : (
                            <span className="stock-page__status stock-page__status--ok">
                              Disponível
                            </span>
                          )}
                        </td>

                        <td>
                          <button
                            type="button"
                            className="stock-page__button stock-page__button--details"
                            onClick={() => void openLots(material)}
                            disabled={!material.active}
                          >
                            Ver lotes
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {selectedMaterial && (
        <section className="stock-page__panel stock-page__lots">
          <div className="stock-page__lots-header">
            <div>
              <h2>Lotes de {selectedMaterial.name}</h2>
              <p>
                Estoque total registrado: {selectedMaterial.current_stock} un. (
                {formatPresentation(selectedMaterial)})
              </p>
            </div>

            <button
              type="button"
              className="stock-page__button stock-page__button--secondary"
              onClick={() => {
                setSelectedMaterial(null);
                setLots([]);
              }}
            >
              Fechar
            </button>
          </div>

          {loadingLots ? (
            <p className="stock-page__message">
              <LoadingOutlined spin /> Carregando lotes...
            </p>
          ) : (
            <>
              {showLotsLoadComplete && (
                <p className="stock-page__message">
                  <CheckOutlined />
                </p>
              )}
              {lots.length === 0 ? (
                <p className="stock-page__message">
                  Nenhum lote cadastrado para este material.
                </p>
              ) : (
                <div className="stock-page__table-wrapper">
                  <table className="stock-page__table">
                    <thead>
                      <tr>
                        <th>Lote</th>
                        <th>Validade</th>
                        <th>Quantidade disponível</th>
                        <th>Situação</th>
                      </tr>
                    </thead>

                    <tbody>
                      {lots.map((lot) => (
                        <tr key={lot.id}>
                          <td>{lot.lot_number}</td>
                          <td>{formatDate(lot.expiration_date)}</td>
                          <td>
                            {lot.current_quantity} un. (
                            {formatPresentation(selectedMaterial)})
                          </td>
                          <td>
                            {isExpired(lot.expiration_date) ? (
                              <span className="stock-page__status stock-page__status--inactive">
                                Vencido
                              </span>
                            ) : isExpiringSoon(lot.expiration_date) ? (
                              <span className="stock-page__status stock-page__status--expiring">
                                Vence em até 7 dias
                              </span>
                            ) : lot.expiration_date ? (
                              <span className="stock-page__status stock-page__status--ok">
                                Dentro da validade
                              </span>
                            ) : (
                              <span className="stock-page__status stock-page__status--ok">
                                Sem validade
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </main>
  );
}
