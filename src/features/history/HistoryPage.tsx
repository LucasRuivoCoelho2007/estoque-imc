import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Empty,
  Space,
  Segmented,
  Statistic,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { FilePdfOutlined, ReloadOutlined } from "@ant-design/icons";
import { api } from "../../api";
import "./HistoryPage.css";

type FilterMode = "day" | "week" | "month" | "year" | "months";
type MovementType = "entry" | "exit" | "adjustment" | "expired";

type Movement = {
  id: string;
  materialName: string;
  userName: string;
  lotNumber: string | null;
  type: MovementType;
  quantity: number;
  notes: string | null;
  occurredAt: string;
};

type MovementBucket = {
  period: string;
  entryQuantity: number;
  exitQuantity: number;
};

type TopMaterial = {
  id: string;
  materialName: string;
  quantity: number;
  activityCount: number;
};

type HistoryData = {
  movements: Movement[];
  summary: {
    totalCount: number;
    entryCount: number;
    exitCount: number;
    entryQuantity: number;
    exitQuantity: number;
  };
  buckets: MovementBucket[];
  topExited: TopMaterial[];
  topRequested: TopMaterial[];
  page: number;
  pageSize: number;
};

type HistoryRequestState = {
  key: string;
  data?: HistoryData;
  error?: string;
};

const movementLabels: Record<MovementType, string> = {
  entry: "Entrada",
  exit: "Saída",
  adjustment: "Ajuste",
  expired: "Saída por vencimento",
};

const movementColors: Record<MovementType, string> = {
  entry: "green",
  exit: "blue",
  adjustment: "gold",
  expired: "red",
};

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromInput(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function monthFromInput(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

function isValidMonth(value: string) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function isValidDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    localDateString(dateFromInput(value)) === value;
}

function getLocalDateRange(
  mode: FilterMode,
  dateValue: string,
  startMonth: string,
  endMonth: string,
) {
  if (mode === "months") {
    if (!isValidMonth(startMonth) || !isValidMonth(endMonth)) {
      return {
        error: "Selecione os meses inicial e final.",
        start: null,
        end: null,
      };
    }

    const start = monthFromInput(startMonth);
    const end = monthFromInput(endMonth);
    if (start > end) {
      return {
        error: "O mês inicial deve ser anterior ou igual ao mês final.",
        start: null,
        end: null,
      };
    }

    return {
      error: "",
      start,
      end: new Date(end.getFullYear(), end.getMonth() + 1, 1),
    };
  }

  if (mode === "year") {
    if (!/^\d{4}$/.test(dateValue.slice(0, 4))) {
      return {
        error: "Selecione um ano válido.",
        start: null,
        end: null,
      };
    }
    const year = Number(dateValue.slice(0, 4));
    return {
      error: "",
      start: new Date(year, 0, 1),
      end: new Date(year + 1, 0, 1),
    };
  }

  if (!isValidDate(dateValue)) {
    return {
      error: "Selecione uma data válida.",
      start: null,
      end: null,
    };
  }

  const selectedDate = dateFromInput(dateValue);
  if (mode === "day") {
    return {
      error: "",
      start: selectedDate,
      end: new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() + 1,
      ),
    };
  }

  if (mode === "week") {
    const start = new Date(selectedDate);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return {
      error: "",
      start,
      end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7),
    };
  }

  return {
    error: "",
    start: new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1),
    end: new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1),
  };
}

function formatQuantity(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function formatBucket(period: string, bucket: "hour" | "day" | "month") {
  const date = new Date(period);
  if (bucket === "hour") {
    return new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  }
  if (bucket === "month") {
    return new Intl.DateTimeFormat("pt-BR", {
      month: "short",
      year: "2-digit",
    }).format(date);
  }
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function formatPdfDate(date: Date) {
  return new Intl.DateTimeFormat("pt-BR").format(date);
}

async function createHistoryPdf(
  report: HistoryData,
  start: Date,
  end: Date,
  mode: FilterMode,
  bucket: "hour" | "day" | "month",
) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const margin = 10;
  const contentWidth = pageWidth - margin * 2;
  const endDate = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
  const filterLabels: Record<FilterMode, string> = {
    day: "Dia",
    week: "Semana",
    month: "Mês",
    year: "Ano",
    months: "Intervalo entre meses",
  };

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(19);
  pdf.text("Histórico de movimentações", margin, 15);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text(
    `${filterLabels[mode]}: ${formatPdfDate(start)} a ${formatPdfDate(endDate)}`,
    margin,
    22,
  );
  pdf.setFontSize(9);
  pdf.text(
    `Entradas: ${formatQuantity(report.summary.entryQuantity)} (${formatQuantity(report.summary.entryCount)} registros)`,
    margin,
    32,
  );
  pdf.text(
    `Saídas: ${formatQuantity(report.summary.exitQuantity)} (${formatQuantity(report.summary.exitCount)} registros)`,
    margin + 80,
    32,
  );
  pdf.text(
    `Movimentações: ${formatQuantity(report.summary.totalCount)}`,
    margin + 160,
    32,
  );

  const chartTop = 42;
  const chartHeight = 32;
  const chartBase = chartTop + chartHeight;
  const maxQuantity = Math.max(
    1,
    ...report.buckets.flatMap((item) => [
      item.entryQuantity,
      item.exitQuantity,
    ]),
  );
  const slotWidth = contentWidth / Math.max(report.buckets.length, 1);
  const barWidth = Math.min(3, slotWidth * 0.32);
  const labelStep = Math.max(1, Math.ceil(report.buckets.length / 16));

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.text("Entradas e saídas no período", margin, chartTop - 3);
  pdf.setDrawColor(220, 226, 234);
  pdf.line(margin, chartBase, pageWidth - margin, chartBase);

  report.buckets.forEach((item, index) => {
    const center = margin + slotWidth * (index + 0.5);
    const entryHeight = (item.entryQuantity / maxQuantity) * chartHeight;
    const exitHeight = (item.exitQuantity / maxQuantity) * chartHeight;
    pdf.setFillColor(56, 158, 13);
    if (entryHeight > 0) {
      pdf.rect(center - barWidth - 0.25, chartBase - entryHeight, barWidth, entryHeight, "F");
    }
    pdf.setFillColor(255, 45, 30);
    if (exitHeight > 0) {
      pdf.rect(center + 0.25, chartBase - exitHeight, barWidth, exitHeight, "F");
    }
    if (index % labelStep === 0) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(6);
      pdf.text(formatBucket(item.period, bucket), center, chartBase + 4, {
        align: "center",
      });
    }
  });
  if (report.buckets.length === 0) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.text("Sem movimentações neste período", margin, chartTop + 16);
  }
  pdf.setFontSize(7);
  pdf.setFillColor(56, 158, 13);
  pdf.rect(pageWidth - 49, chartTop - 2, 3, 3, "F");
  pdf.setTextColor(60, 70, 80);
  pdf.text("Entradas", pageWidth - 44, chartTop + 1);
  pdf.setFillColor(255, 45, 30);
  pdf.rect(pageWidth - 26, chartTop - 2, 3, 3, "F");
  pdf.text("Saídas", pageWidth - 21, chartTop + 1);
  pdf.setTextColor(0, 0, 0);

  const listTop = 88;
  const listGap = 10;
  const listWidth = (contentWidth - listGap) / 2;
  const lists = [
    { title: "Materiais com mais saídas", items: report.topExited },
    { title: "Materiais mais requisitados", items: report.topRequested },
  ];

  lists.forEach((list, listIndex) => {
    const x = margin + listIndex * (listWidth + listGap);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.text(list.title, x, listTop);
    pdf.setFontSize(7);
    pdf.text("Material", x, listTop + 6);
    pdf.text("Quantidade", x + listWidth - 35, listTop + 6);
    pdf.text("Ocorrências", x + listWidth - 15, listTop + 6);
    pdf.setDrawColor(220, 226, 234);
    pdf.line(x, listTop + 8, x + listWidth, listTop + 8);

    list.items.forEach((item, index) => {
      const y = listTop + 13 + index * 5;
      pdf.setFont("helvetica", "normal");
      pdf.text(`${index + 1}. ${item.materialName}`, x, y, {
        maxWidth: listWidth - 66,
      });
      pdf.text(formatQuantity(item.quantity), x + listWidth - 35, y);
      pdf.text(formatQuantity(item.activityCount), x + listWidth - 15, y);
    });
    if (list.items.length === 0) {
      pdf.setFont("helvetica", "normal");
      pdf.text("Nenhum material no período", x, listTop + 14);
    }
  });

  const maxListItems = Math.max(
    report.topExited.length,
    report.topRequested.length,
    1,
  );
  const firstTableTop = listTop + 18 + maxListItems * 5;
  const drawTableHeader = (top: number) => {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(13);
    pdf.text("Movimentações detalhadas", margin, top + 4);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text(
      `${formatPdfDate(start)} a ${formatPdfDate(endDate)}`,
      pageWidth - margin,
      top + 4,
      { align: "right" },
    );
    const headerTop = top + 7;
    const headers = [
      { label: "Data e hora", x: margin, width: 30 },
      { label: "Material", x: margin + 30, width: 41 },
      { label: "Tipo", x: margin + 71, width: 18 },
      { label: "Quantidade", x: margin + 89, width: 22 },
      { label: "Lote", x: margin + 111, width: 26 },
      { label: "Responsável", x: margin + 137, width: 35 },
      { label: "Observação", x: margin + 172, width: contentWidth - 172 },
    ];
    pdf.setFillColor(242, 245, 249);
    pdf.rect(margin, headerTop, contentWidth, 7, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7);
    headers.forEach((header) =>
      pdf.text(header.label, header.x + 1, headerTop + 4.7),
    );
    pdf.setTextColor(0, 0, 0);
    return { y: headerTop + 10, headers };
  };

  let { y, headers } = drawTableHeader(firstTableTop);
  const pageHeight = pdf.internal.pageSize.getHeight();
  report.movements.forEach((movement) => {
    const values = [
      new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(movement.occurredAt)),
      movement.materialName,
      movementLabels[movement.type],
      formatQuantity(movement.quantity),
      movement.lotNumber ?? "Sem rastreio",
      movement.userName,
      movement.notes || "—",
    ];
    const cellLines = values.map((value, index) =>
      pdf.splitTextToSize(value, headers[index].width - 2) as string[],
    );
    const rowHeight = Math.max(
      6,
      ...cellLines.map((lines) => lines.length * 3.2 + 2),
    );
    if (y + rowHeight > pageHeight - margin) {
      pdf.addPage();
      ({ y, headers } = drawTableHeader(margin));
    }

    cellLines.forEach((lines, index) => {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7);
      pdf.text(lines, headers[index].x + 1, y + 3);
    });
    pdf.setDrawColor(232, 236, 241);
    pdf.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);
    y += rowHeight;
  });

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(110, 120, 130);
    pdf.text(
      `Página ${page} de ${pageCount}`,
      pageWidth - margin,
      pdf.internal.pageSize.getHeight() - 5,
      { align: "right" },
    );
  }
  if (report.movements.length === 0) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text("Nenhuma movimentação encontrada neste período.", margin, y + 4);
  }

  const filename = `historico-${localDateString(start)}-a-${localDateString(endDate)}.pdf`;
  pdf.save(filename);
}

const columns: ColumnsType<Movement> = [
  {
    title: "Data e hora",
    dataIndex: "occurredAt",
    key: "occurredAt",
    render: (value: string) =>
      new Intl.DateTimeFormat("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(value)),
  },
  { title: "Material", dataIndex: "materialName", key: "materialName" },
  {
    title: "Lote",
    dataIndex: "lotNumber",
    key: "lotNumber",
    render: (value: string | null) => value || "Sem rastreio",
  },
  {
    title: "Movimentação",
    dataIndex: "type",
    key: "type",
    render: (type: MovementType) => (
      <Tag color={movementColors[type]}>{movementLabels[type]}</Tag>
    ),
  },
  {
    title: "Quantidade",
    dataIndex: "quantity",
    key: "quantity",
    render: (value: number) => formatQuantity(value),
  },
  { title: "Responsável", dataIndex: "userName", key: "userName" },
  {
    title: "Observação",
    dataIndex: "notes",
    key: "notes",
    render: (value: string | null) => value || "—",
  },
];

const topMaterialColumns: ColumnsType<TopMaterial> = [
  {
    title: "Material",
    dataIndex: "materialName",
    key: "materialName",
  },
  {
    title: "Quantidade",
    dataIndex: "quantity",
    key: "quantity",
    align: "right",
    render: (value: number) => formatQuantity(value),
  },
  {
    title: "Ocorrências",
    dataIndex: "activityCount",
    key: "activityCount",
    align: "right",
    render: (value: number) => formatQuantity(value),
  },
];

export function HistoryPage() {
  const [today] = useState(() => localDateString(new Date()));
  const [currentYear] = useState(() => new Date().getFullYear());
  const currentMonth = today.slice(0, 7);
  const [mode, setMode] = useState<FilterMode>("week");
  const [dateValue, setDateValue] = useState(today);
  const [startMonth, setStartMonth] = useState(currentMonth);
  const [endMonth, setEndMonth] = useState(currentMonth);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [requestState, setRequestState] = useState<HistoryRequestState | null>(
    null,
  );

  const range = useMemo(
    () => getLocalDateRange(mode, dateValue, startMonth, endMonth),
    [dateValue, endMonth, mode, startMonth],
  );
  const bucket = useMemo<"hour" | "day" | "month">(() => {
    if (mode === "day") return "hour";
    if (mode === "year") return "month";
    if (
      mode === "months" &&
      range.start &&
      range.end &&
      range.end.getTime() - range.start.getTime() > 62 * 24 * 60 * 60 * 1000
    ) {
      return "month";
    }
    return "day";
  }, [mode, range]);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const queryKey = [
    range.start?.toISOString() ?? "",
    range.end?.toISOString() ?? "",
    page,
    bucket,
    reloadKey,
  ].join("|");
  const hasValidRange = Boolean(range.start && range.end && !range.error);
  const data =
    requestState?.key === queryKey ? requestState.data ?? null : null;
  const error =
    requestState?.key === queryKey ? requestState.error ?? "" : "";
  const loading =
    hasValidRange && requestState?.key !== queryKey;

  useEffect(() => {
    if (!range.start || !range.end || range.error) {
      return;
    }

    let cancelled = false;
    const params = new URLSearchParams({
      from: range.start.toISOString(),
      to: range.end.toISOString(),
      page: String(page),
      bucket,
      timeZone,
    });

    api<HistoryData>(`/movements?${params.toString()}`)
      .then((result) => {
        if (!cancelled) setRequestState({ key: queryKey, data: result });
      })
      .catch((requestError: unknown) => {
        if (!cancelled) {
          setRequestState({
            key: queryKey,
            error:
              requestError instanceof Error
                ? requestError.message
                : "Não foi possível carregar o histórico.",
          });
        }
      })

    return () => {
      cancelled = true;
    };
  }, [bucket, page, queryKey, range, timeZone]);

  const maximumQuantity = Math.max(
    1,
    ...(data?.buckets ?? []).flatMap((item) => [
      item.entryQuantity,
      item.exitQuantity,
    ]),
  );

  function changeMode(value: string) {
    setMode(value as FilterMode);
    setPage(1);
  }

  async function generatePdf() {
    if (!range.start || !range.end || range.error) return;

    setPdfLoading(true);
    setPdfError("");
    try {
      const exportPageSize = 1000;
      const params = new URLSearchParams({
        from: range.start.toISOString(),
        to: range.end.toISOString(),
        page: "1",
        pageSize: String(exportPageSize),
        bucket,
        timeZone,
      });
      const report = await api<HistoryData>(`/movements?${params.toString()}`);
      const movements = [...report.movements];
      const totalPages = Math.ceil(report.summary.totalCount / report.pageSize);

      for (let exportPage = 2; exportPage <= totalPages; exportPage += 1) {
        params.set("page", String(exportPage));
        const result = await api<HistoryData>(
          `/movements?${params.toString()}`,
        );
        movements.push(...result.movements);
      }

      await createHistoryPdf(
        { ...report, movements },
        range.start,
        range.end,
        mode,
        bucket,
      );
    } catch (requestError) {
      setPdfError(
        requestError instanceof Error
          ? requestError.message
          : "Não foi possível gerar o PDF do histórico.",
      );
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <main className="history-page">
      <header className="history-page__header">
        <div>
          <Typography.Title level={2}>Histórico de movimentações</Typography.Title>
          <Typography.Paragraph type="secondary">
            Acompanhe entradas, saídas e ajustes do estoque no período escolhido.
          </Typography.Paragraph>
        </div>
        <Space className="history-page__header-actions" wrap>
          <Button
            icon={<FilePdfOutlined />}
            loading={pdfLoading}
            disabled={!hasValidRange}
            onClick={() => void generatePdf()}
          >
            Gerar PDF
          </Button>
          <Button
            icon={<ReloadOutlined />}
            loading={loading}
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Atualizar
          </Button>
        </Space>
      </header>

      {pdfError && (
        <Alert
          type="error"
          showIcon
          message={pdfError}
          closable
          onClose={() => setPdfError("")}
        />
      )}

      <Card className="history-page__panel" title="Filtrar período">
        <div className="history-page__overview">
          <div className="history-page__filter-controls">
            <Segmented
              value={mode}
              options={[
                { label: "Dia", value: "day" },
                { label: "Semana", value: "week" },
                { label: "Mês", value: "month" },
                { label: "Ano", value: "year" },
                { label: "Entre meses", value: "months" },
              ]}
              onChange={changeMode}
            />
            <div className="history-page__filters">
              {mode === "months" ? (
                <>
                  <label>
                    De
                    <input
                      type="month"
                      value={startMonth}
                      onChange={(event) => {
                        setStartMonth(event.target.value);
                        setPage(1);
                      }}
                      aria-label="Mês inicial"
                    />
                  </label>
                  <label>
                    Até
                    <input
                      type="month"
                      value={endMonth}
                      onChange={(event) => {
                        setEndMonth(event.target.value);
                        setPage(1);
                      }}
                      aria-label="Mês final"
                    />
                  </label>
                </>
              ) : mode === "year" ? (
                <label>
                  Ano
                  <input
                    type="number"
                    min="2000"
                    max={currentYear + 1}
                    value={dateValue.slice(0, 4)}
                    onChange={(event) => {
                      const year = Number(event.target.value);
                      if (year >= 2000 && year <= currentYear + 1) {
                        setDateValue(`${year}-${dateValue.slice(5)}`);
                        setPage(1);
                      }
                    }}
                    aria-label="Ano do histórico"
                  />
                </label>
              ) : (
                <label>
                  {mode === "day"
                    ? "Data"
                    : mode === "week"
                      ? "Escolha um dia da semana"
                      : "Mês"}
                  <input
                    type={mode === "month" ? "month" : "date"}
                    value={mode === "month" ? dateValue.slice(0, 7) : dateValue}
                    onChange={(event) => {
                      const selectedValue = event.target.value;
                      setDateValue(
                        mode === "month" ? `${selectedValue}-01` : selectedValue,
                      );
                      setPage(1);
                    }}
                    aria-label={
                      mode === "day"
                        ? "Dia do histórico"
                        : mode === "month"
                          ? "Mês do histórico"
                          : "Dia da semana do histórico"
                    }
                  />
                </label>
              )}
            </div>
            {range.error && <Alert type="warning" showIcon message={range.error} />}
          </div>

          <div className="history-page__summary">
            <div className="history-page__summary-item">
              <Statistic
                title="Quantidade recebida"
                value={data?.summary.entryQuantity ?? 0}
                formatter={(value) => formatQuantity(Number(value))}
                loading={loading}
              />
              <Typography.Text type="secondary">
                {formatQuantity(data?.summary.entryCount ?? 0)} entradas
              </Typography.Text>
            </div>
            <div className="history-page__summary-item">
              <Statistic
                title="Quantidade retirada"
                value={data?.summary.exitQuantity ?? 0}
                formatter={(value) => formatQuantity(Number(value))}
                loading={loading}
              />
              <Typography.Text type="secondary">
                {formatQuantity(data?.summary.exitCount ?? 0)} saídas
              </Typography.Text>
            </div>
            <div className="history-page__summary-item">
              <Statistic
                title="Movimentações no período"
                value={data?.summary.totalCount ?? 0}
                loading={loading}
              />
              <Typography.Text type="secondary">
                Entradas, saídas e ajustes
              </Typography.Text>
            </div>
          </div>
        </div>
        <section className="history-page__chart-section">
          <div className="history-page__chart-header">
            <Typography.Title level={5}>
              Entradas e saídas no período
            </Typography.Title>
            <div className="history-page__legend">
              <span><i className="history-page__legend-entry" /> Entradas</span>
              <span><i className="history-page__legend-exit" /> Saídas</span>
            </div>
          </div>
          {data?.buckets.length ? (
            <div
              className="history-page__chart"
              role="img"
              aria-label="Gráfico de quantidades de entradas e saídas"
            >
              {data.buckets.map((item) => (
                <div className="history-page__chart-column" key={item.period}>
                  <div className="history-page__chart-bars">
                    <div
                      className="history-page__bar history-page__bar--entry"
                      style={{
                        height: item.entryQuantity
                          ? `${Math.max(3, (item.entryQuantity / maximumQuantity) * 100)}%`
                          : "0%",
                      }}
                      title={`Entradas: ${formatQuantity(item.entryQuantity)}`}
                    />
                    <div
                      className="history-page__bar history-page__bar--exit"
                      style={{
                        height: item.exitQuantity
                          ? `${Math.max(3, (item.exitQuantity / maximumQuantity) * 100)}%`
                          : "0%",
                      }}
                      title={`Saídas: ${formatQuantity(item.exitQuantity)}`}
                    />
                  </div>
                  <span>{formatBucket(item.period, bucket)}</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={
                loading
                  ? "Carregando movimentações"
                  : "Sem movimentações neste período"
              }
            />
          )}
        </section>
      </Card>

      {error && (
        <Alert
          type="error"
          showIcon
          message={error}
          action={
            <Button size="small" onClick={() => setReloadKey((key) => key + 1)}>
              Tentar novamente
            </Button>
          }
        />
      )}

      <Card className="history-page__panel" title="Materiais mais requisitados">
        <div className="history-page__top-materials">
          <section>
            <Typography.Title level={5}>
              Materiais com mais saídas
            </Typography.Title>
            <Table
              rowKey="id"
              columns={topMaterialColumns}
              dataSource={data?.topExited ?? []}
              loading={loading}
              pagination={false}
              size="small"
              scroll={{ x: 420 }}
              locale={{
                emptyText: <Empty description="Nenhuma saída no período" />,
              }}
            />
          </section>
          <section>
            <Typography.Title level={5}>
              Materiais mais requisitados
            </Typography.Title>
            <Table
              rowKey="id"
              columns={topMaterialColumns}
              dataSource={data?.topRequested ?? []}
              loading={loading}
              pagination={false}
              size="small"
              scroll={{ x: 420 }}
              locale={{
                emptyText: <Empty description="Nenhuma requisição no período" />,
              }}
            />
          </section>
        </div>
      </Card>

      <Card className="history-page__panel" title="Movimentações detalhadas">
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data?.movements ?? []}
          loading={loading}
          size="small"
          scroll={{ x: 900 }}
          locale={{
            emptyText: <Empty description="Nenhuma movimentação encontrada" />,
          }}
          pagination={{
            current: page,
            pageSize: data?.pageSize ?? 50,
            total: data?.summary.totalCount ?? 0,
            showSizeChanger: false,
            onChange: (nextPage) => setPage(nextPage),
          }}
        />
      </Card>
    </main>
  );
}
