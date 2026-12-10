import "dotenv/config";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import { pool } from "./db.js";

const app = express();
const port = Number(process.env.API_PORT || 3001);
const cookieName = "estoque_session";
const sessionDurationSeconds = 8 * 60 * 60;
const jwtSecret = process.env.JWT_SECRET;

if (
  !jwtSecret ||
  jwtSecret.length < 32 ||
  jwtSecret.startsWith("replace-with-")
) {
  console.error(
    "Configure JWT_SECRET com pelo menos 32 caracteres no arquivo .env.",
  );
  process.exit(1);
}

app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "20kb" }));
app.use(cookieParser());

const isProduction = process.env.NODE_ENV === "production";
const sessionCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/",
};

const publicUserSelect = `
  id, name, email, role, active, department_id AS "departmentId",
  created_at AS "createdAt", updated_at AS "updatedAt"
`;

async function writeAudit(
  client,
  actorId,
  action,
  targetType,
  targetId,
  details = {},
) {
  await client.query(
    `INSERT INTO audit_logs(actor_id, action, target_type, target_id, details)
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [
      actorId,
      action,
      targetType,
      targetId == null ? null : String(targetId),
      JSON.stringify(details),
    ],
  );
}

async function recordLotConsumption(client, materialId, userId, quantity, notes) {
  const { rows: lots } = await client.query(
    `SELECT id, current_quantity
       FROM material_lots
      WHERE material_id = $1 AND current_quantity > 0
      ORDER BY expiration_date ASC NULLS LAST, created_at ASC, id ASC
      FOR UPDATE`,
    [materialId],
  );

  let remaining = quantity;
  const movements = [];
  for (const lot of lots) {
    if (remaining <= 0) break;
    const quantityFromLot = Math.min(Number(lot.current_quantity), remaining);
    await client.query(
      `UPDATE material_lots
          SET current_quantity = current_quantity - $2
        WHERE id = $1`,
      [lot.id, quantityFromLot],
    );
    const { rows } = await client.query(
      `INSERT INTO stock_movements
         (material_id, user_id, type, quantity, notes, lot_id)
       VALUES ($1, $2, 'exit', $3, $4, $5)
       RETURNING id, material_id AS "materialId",
                 user_id AS "userId", occurred_at AS "occurredAt",
                 type, quantity, notes, lot_id AS "lotId"`,
      [materialId, userId, quantityFromLot, notes, lot.id],
    );
    movements.push(rows[0]);
    remaining -= quantityFromLot;
  }

  // Mantém saídas de saldos legados que ainda não possuem vínculo com lote.
  if (remaining > 0) {
    const { rows } = await client.query(
      `INSERT INTO stock_movements
         (material_id, user_id, type, quantity, notes)
       VALUES ($1, $2, 'exit', $3, $4)
       RETURNING id, material_id AS "materialId",
                 user_id AS "userId", occurred_at AS "occurredAt",
                 type, quantity, notes, lot_id AS "lotId"`,
      [materialId, userId, remaining, notes],
    );
    movements.push(rows[0]);
  }

  return movements;
}

async function processExpiredLots() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const { rows: candidates } = await client.query(`
      SELECT material_id::text AS "materialId"
        FROM material_lots
       WHERE expiration_date < (now() AT TIME ZONE 'America/Sao_Paulo')::date
         AND current_quantity > 0
       GROUP BY material_id
       ORDER BY material_id
    `);
    for (const candidate of candidates) {
      await client.query(
        "SELECT id FROM materials WHERE id = $1 FOR UPDATE",
        [candidate.materialId],
      );
    }

    const candidateIds = candidates.map((candidate) => candidate.materialId);
    const lots = candidateIds.length
      ? (
          await client.query(
            `SELECT id::text AS id,
                    material_id::text AS "materialId",
                    lot_number AS "lotNumber",
                    expiration_date::text AS "expirationDate",
                    current_quantity AS "currentQuantity"
               FROM material_lots
              WHERE material_id = ANY($1::bigint[])
                AND expiration_date < (now() AT TIME ZONE 'America/Sao_Paulo')::date
                AND current_quantity > 0
              ORDER BY material_id, expiration_date, id
              FOR UPDATE SKIP LOCKED`,
            [candidateIds],
          )
        ).rows
      : [];

    let processedLots = 0;
    for (const lot of lots) {
      const quantity = Number(lot.currentQuantity);
      await client.query(
        "UPDATE material_lots SET current_quantity = 0 WHERE id = $1",
        [lot.id],
      );

      if (quantity > 0) {
        await client.query(
          `UPDATE materials
              SET current_stock = GREATEST(current_stock - $2, 0),
                  updated_at = now()
            WHERE id = $1`,
          [lot.materialId, quantity],
        );
        await client.query(
          `INSERT INTO stock_movements
             (material_id, user_id, type, quantity, notes, lot_id)
           VALUES ($1, NULL, 'expired', $2, $3, $4)`,
          [
            lot.materialId,
            quantity,
            `Baixa automática por vencimento do lote ${lot.lotNumber}.`,
            lot.id,
          ],
        );
        await writeAudit(
          client,
          null,
          "stock.expired",
          "material",
          lot.materialId,
          {
            lotId: lot.id,
            lotNumber: lot.lotNumber,
            expirationDate: lot.expirationDate,
            quantity,
          },
        );
      }
      processedLots += 1;
    }

    await client.query("COMMIT");
    return processedLots;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function safeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    active: row.active,
    departmentId: row.departmentId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function requireAuth(req, res, next) {
  const token = req.cookies[cookieName];
  if (!token)
    return res.status(401).json({ message: "Autenticação necessária." });

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret, {
      issuer: "estoque-imc",
      audience: "estoque-imc-web",
    });
  } catch {
    res.clearCookie(cookieName, sessionCookieOptions);
    return res.status(401).json({ message: "Sessão inválida ou expirada." });
  }

  pool
    .query(
      `SELECT u.id, u.name, u.email, u.role, u.active
       FROM auth_sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_id = $1 AND s.user_id = $2
        AND s.revoked_at IS NULL AND s.expires_at > now() AND u.active = true`,
      [payload.jti, payload.sub],
    )
    .then(({ rows }) => {
      if (!rows[0]) {
        res.clearCookie(cookieName, sessionCookieOptions);
        return res
          .status(401)
          .json({ message: "Sessão encerrada ou usuário inativo." });
      }
      req.user = rows[0];
      next();
    })
    .catch(next);
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res
      .status(403)
      .json({ message: "Apenas administradores podem gerenciar este recurso." });
  }
  next();
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Muitas tentativas. Aguarde 15 minutos e tente novamente.",
  },
});

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.post("/api/auth/login", loginLimiter, async (req, res, next) => {
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";
  const password =
    typeof req.body?.password === "string" ? req.body.password : "";

  if (!email || !password || email.length > 254 || password.length > 200) {
    return res.status(400).json({ message: "Informe e-mail e senha." });
  }

  try {
    const { rows } = await pool.query(
      `SELECT id, name, email, password_hash, role, active FROM users WHERE lower(email) = $1`,
      [email],
    );
    const user = rows[0];
    const passwordMatches = user
      ? await bcrypt.compare(password, user.password_hash)
      : false;

    if (!user || !user.active || !passwordMatches) {
      return res.status(401).json({ message: "E-mail ou senha inválidos." });
    }

    const tokenId = randomUUID();
    const expiresAt = new Date(Date.now() + sessionDurationSeconds * 1000);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "INSERT INTO auth_sessions(token_id, user_id, expires_at) VALUES ($1, $2, $3)",
        [tokenId, user.id, expiresAt],
      );
      await writeAudit(client, user.id, "auth.login", "user", user.id);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    const token = jwt.sign({ jti: tokenId }, jwtSecret, {
      subject: String(user.id),
      expiresIn: sessionDurationSeconds,
      issuer: "estoque-imc",
      audience: "estoque-imc-web",
    });
    res.cookie(cookieName, token, {
      ...sessionCookieOptions,
      maxAge: sessionDurationSeconds * 1000,
    });
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/logout", async (req, res, next) => {
  const token = req.cookies[cookieName];
  res.clearCookie(cookieName, sessionCookieOptions);
  if (!token) return res.status(204).end();

  try {
    let payload;
    try {
      payload = jwt.verify(token, jwtSecret, {
        issuer: "estoque-imc",
        audience: "estoque-imc-web",
      });
    } catch {
      return res.status(204).end();
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query(
        `UPDATE auth_sessions SET revoked_at = now()
          WHERE token_id = $1 AND user_id = $2 AND revoked_at IS NULL
          RETURNING user_id`,
        [payload.jti, payload.sub],
      );
      if (rows[0])
        await writeAudit(
          client,
          rows[0].user_id,
          "auth.logout",
          "user",
          rows[0].user_id,
        );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

// Registra uma entrada de material com lote e validade
app.post(
  "/api/materials/entries",
  requireAuth,
  requireStockManager,
  async (req, res, next) => {
    const { material_id, quantity, lot_number, expiration_date, notes } =
      req.body ?? {};

    if (!Number.isSafeInteger(material_id) || material_id <= 0) {
      return res.status(400).json({ message: "ID do material inválido." });
    }

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        message: "A quantidade deve ser um número inteiro maior que zero.",
      });
    }

    if (!lot_number || typeof lot_number !== "string" || !lot_number.trim()) {
      return res.status(400).json({ message: "Número do lote inválido." });
    }

    if (
      expiration_date !== null &&
      expiration_date !== undefined &&
      (typeof expiration_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(expiration_date) ||
        Number.isNaN(Date.parse(`${expiration_date}T00:00:00`)))
    ) {
      return res.status(400).json({ message: "Data de validade inválida." });
    }

    try {
      const client = await pool.connect();

      try {
        await client.query("BEGIN");

        // Verifica se o material existe e está ativo
        const found = await client.query(
          "SELECT id, name, perishable FROM materials WHERE id = $1 AND active = true FOR UPDATE",
          [material_id],
        );

        if (!found.rows[0]) {
          await client.query("ROLLBACK");
          return res.status(404).json({
            message: "Material não encontrado ou inativo.",
          });
        }

        if (found.rows[0].perishable && !expiration_date) {
          await client.query("ROLLBACK");
          return res.status(400).json({
            message: "Informe a data de validade deste material.",
          });
        }

        // 1. Insere ou atualiza o lote na tabela material_lots
        // Se já existir o mesmo material com o mesmo lote e mesma validade, soma a quantidade
        const lotResult = await client.query(
          `
          INSERT INTO material_lots (material_id, lot_number, expiration_date, current_quantity)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (
            material_id,
            lot_number,
            (COALESCE(expiration_date, DATE '9999-12-31'))
          )
          DO UPDATE SET current_quantity = material_lots.current_quantity + EXCLUDED.current_quantity
          RETURNING id, current_quantity
          `,
          [material_id, lot_number.trim(), expiration_date, quantity],
        );

        const lotId = lotResult.rows[0].id;

        // 2. Atualiza o estoque total na tabela materials
        const updateMaterial = await client.query(
          `
          UPDATE materials
             SET current_stock = current_stock + $2,
                 updated_at = now()
           WHERE id = $1
           RETURNING id, name, current_stock, minimum_stock, unit
          `,
          [material_id, quantity],
        );

        // 3. Registra a movimentação de estoque vinculando o lote (lot_id)
        const movementResult = await client.query(
          `
          INSERT INTO stock_movements
            (material_id, user_id, type, quantity, notes, lot_id)
          VALUES ($1, $2, 'entry', $3, $4, $5)
          RETURNING id, material_id AS "materialId",
                    user_id AS "userId", occurred_at AS "occurredAt",
                    type, quantity, notes, lot_id AS "lotId"
          `,
          [
            material_id,
            req.user.id,
            quantity,
            typeof notes === "string" && notes.trim() ? notes.trim() : null,
            lotId,
          ],
        );

        await writeAudit(
          client,
          req.user.id,
          "stock.entry_with_lot",
          "material",
          material_id,
          { quantity, lot_number: lot_number.trim(), expiration_date },
        );

        await client.query("COMMIT");

        res.status(201).json({
          movement: movementResult.rows[0],
          material: updateMaterial.rows[0],
        });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      next(error);
    }
  },
);

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

function requireStockManager(req, res, next) {
  if (!["admin", "stock_manager"].includes(req.user?.role)) {
    return res.status(403).json({
      message:
        "Apenas administradores e responsáveis pelo estoque podem realizar esta operação.",
    });
  }

  next();
}

function requireRequester(req, res, next) {
  if (req.user?.role !== "requester") {
    return res.status(403).json({
      message: "Apenas solicitantes podem criar e consultar suas requisições.",
    });
  }
  next();
}

// Lista os materiais cadastrados.
app.get("/api/materials", requireAuth, async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, name, description, unit_type, unit, unit_amount, size,
             perishable,
             current_stock, minimum_stock, active,
             created_at AS "createdAt",
             updated_at AS "updatedAt"
        FROM materials
       ORDER BY name, id
    `);

    res.json({ materials: rows });
  } catch (error) {
    next(error);
  }
});

app.get("/api/materials/low-stock", requireAuth, async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT id::text, name,
             CASE WHEN unit_type = 'size' THEN size ELSE unit END AS unit,
             current_stock AS "currentStock",
             minimum_stock AS "minimumStock",
             minimum_stock - current_stock AS "missingQuantity"
        FROM materials
       WHERE active = true
         AND minimum_stock > 0
         AND current_stock <= minimum_stock
       ORDER BY (minimum_stock - current_stock) DESC, name, id
    `);

    res.json({ materials: rows });
  } catch (error) {
    next(error);
  }
});

app.get(
  "/api/materials/expiration-alerts",
  requireAuth,
  requireStockManager,
  async (_req, res, next) => {
    try {
      await processExpiredLots();
      const { rows } = await pool.query(`
        SELECT ml.id::text AS id,
               m.name AS "materialName",
               CASE WHEN m.unit_type = 'size' THEN m.size ELSE m.unit END AS unit,
               ml.lot_number AS "lotNumber",
               ml.expiration_date::text AS "expirationDate",
               ml.current_quantity AS "currentQuantity",
               COALESCE(expired.quantity, 0) AS "expiredQuantity",
               (ml.expiration_date - ((now() AT TIME ZONE 'America/Sao_Paulo')::date))::int
                 AS "daysUntilExpiration"
          FROM material_lots ml
          JOIN materials m ON m.id = ml.material_id
          LEFT JOIN LATERAL (
            SELECT sum(sm.quantity)::int AS quantity
              FROM stock_movements sm
             WHERE sm.lot_id = ml.id AND sm.type = 'expired'
          ) expired ON true
         WHERE ml.expiration_date IS NOT NULL
           AND ml.expiration_date <= ((now() AT TIME ZONE 'America/Sao_Paulo')::date + 7)
           AND (ml.current_quantity > 0 OR expired.quantity > 0)
         ORDER BY ml.expiration_date, m.name, ml.id
      `);
      const upcomingCount = rows.filter(
        (lot) => lot.daysUntilExpiration >= 0 && lot.currentQuantity > 0,
      ).length;
      res.json({ lots: rows, upcomingCount });
    } catch (error) {
      next(error);
    }
  },
);

function requisitionListSql(whereClause = "", newestFirst = false) {
  const direction = newestFirst ? "DESC" : "ASC";
  return `
    SELECT r.id::text AS id,
           r.status,
           r.notes,
           r.created_at AS "createdAt",
           requester.name AS "requesterName",
           COALESCE(d.name, 'Sem setor') AS "departmentName",
           COALESCE(
             json_agg(json_build_object(
               'materialId', m.id::text,
               'name', m.name,
               'unit', CASE WHEN m.unit_type = 'size' THEN m.size ELSE m.unit END,
               'quantity', ri.quantity,
               'approvedQuantity', ri.approved_quantity
             ) ORDER BY m.name) FILTER (WHERE ri.id IS NOT NULL),
             '[]'::json
           ) AS items
      FROM requisitions r
      JOIN users requester ON requester.id = r.requester_id
      LEFT JOIN departments d ON d.id = r.department_id
      LEFT JOIN requisition_items ri ON ri.requisition_id = r.id
      LEFT JOIN materials m ON m.id = ri.material_id
      ${whereClause}
     GROUP BY r.id, requester.name, d.name
     ORDER BY r.created_at ${direction}, r.id ${direction}
  `;
}

app.get(
  "/api/requisitions/mine",
  requireAuth,
  requireRequester,
  async (req, res, next) => {
    try {
      const { rows } = await pool.query(
        requisitionListSql("WHERE r.requester_id = $1", true),
        [req.user.id],
      );
      res.json({ requisitions: rows });
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/requisitions/pending/count",
  requireAuth,
  requireStockManager,
  async (_req, res, next) => {
    try {
      const { rows } = await pool.query(
        "SELECT count(*)::int AS count FROM requisitions WHERE status = 'pending'",
      );
      res.json({ count: rows[0].count });
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/requisitions",
  requireAuth,
  requireStockManager,
  async (_req, res, next) => {
    try {
      const { rows } = await pool.query(requisitionListSql("", true));
      res.json({ requisitions: rows });
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  "/api/requisitions/:id/review",
  requireAuth,
  requireStockManager,
  async (req, res, next) => {
    const requisitionId = Number(req.params.id);
    const { status, comment, approvedItems } = req.body ?? {};

    if (!Number.isSafeInteger(requisitionId) || requisitionId <= 0) {
      return res.status(400).json({ message: "ID da requisição inválido." });
    }
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Decisão inválida. Selecione aprovar ou negar a requisição.",
      });
    }
    if (comment !== undefined && (typeof comment !== "string" || comment.length > 2000)) {
      return res.status(400).json({ message: "Comentário inválido." });
    }

    const requestedApprovals = new Map();
    if (status === "approved" && approvedItems !== undefined) {
      if (!Array.isArray(approvedItems)) {
        return res.status(400).json({ message: "Informe as quantidades aprovadas por item." });
      }

      for (const item of approvedItems) {
        const materialId =
          typeof item?.materialId === "string" && /^[1-9]\d*$/.test(item.materialId)
            ? item.materialId
            : Number.isSafeInteger(item?.materialId) && item.materialId > 0
              ? String(item.materialId)
              : null;
        if (
          !materialId ||
          !Number.isSafeInteger(item?.quantity) ||
          item.quantity < 0 ||
          requestedApprovals.has(materialId)
        ) {
          return res.status(400).json({ message: "As quantidades aprovadas são inválidas." });
        }
        requestedApprovals.set(materialId, item.quantity);
      }
    }

    const normalizedComment = typeof comment === "string" ? comment.trim() : "";

    try {
      if (status === "approved") await processExpiredLots();
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { rows: requisitions } = await client.query(
          `SELECT id, status
             FROM requisitions
            WHERE id = $1
            FOR UPDATE`,
          [requisitionId],
        );
        const requisition = requisitions[0];
        if (!requisition) {
          await client.query("ROLLBACK");
          return res.status(404).json({ message: "Requisição não encontrada." });
        }
        if (requisition.status !== "pending") {
          await client.query("ROLLBACK");
          return res.status(409).json({
            message: "Esta requisição já foi revisada.",
          });
        }

        let finalStatus = status;
        const approvedItemDetails = [];

        if (status === "approved") {
          const { rows: items } = await client.query(
            `SELECT m.id::text AS "materialId", m.name, m.active,
                    m.current_stock AS "currentStock",
                    ri.quantity
               FROM requisition_items ri
               JOIN materials m ON m.id = ri.material_id
              WHERE ri.requisition_id = $1
              ORDER BY m.id
              FOR UPDATE OF m`,
            [requisitionId],
          );

          if (items.length === 0) {
            await client.query("ROLLBACK");
            return res.status(409).json({
              message: "Esta requisição não possui itens para aprovar.",
            });
          }

          const itemIds = new Set(items.map((item) => item.materialId));
          const hasUnknownItem = [...requestedApprovals.keys()].some(
            (materialId) => !itemIds.has(materialId),
          );
          const hasMissingItem =
            approvedItems !== undefined &&
            items.some((item) => !requestedApprovals.has(item.materialId));
          if (hasUnknownItem || hasMissingItem) {
            await client.query("ROLLBACK");
            return res.status(400).json({
              message: "A lista de itens aprovados não corresponde à requisição.",
            });
          }

          const reviewedItems = items.map((item) => ({
            ...item,
            approvedQuantity:
              approvedItems === undefined
                ? Number(item.quantity)
                : requestedApprovals.get(item.materialId),
          }));
          const quantitiesAboveRequest = reviewedItems.filter(
            (item) => item.approvedQuantity > Number(item.quantity),
          );
          if (quantitiesAboveRequest.length > 0) {
            await client.query("ROLLBACK");
            return res.status(400).json({
              message: `A quantidade aprovada não pode superar a solicitada para: ${quantitiesAboveRequest
                .map((item) => item.name)
                .join(", ")}.`,
            });
          }

          if (!reviewedItems.some((item) => item.approvedQuantity > 0)) {
            await client.query("ROLLBACK");
            return res.status(400).json({
              message: "Aprove ao menos uma quantidade ou negue a requisição.",
            });
          }

          const unavailableItems = reviewedItems.filter(
            (item) => item.approvedQuantity > 0 && !item.active,
          );
          if (unavailableItems.length > 0) {
            await client.query("ROLLBACK");
            return res.status(409).json({
              message: `Não é possível aprovar: ${unavailableItems
                .map((item) => item.name)
                .join(", ")} está(ão) inativo(s).`,
            });
          }

          const insufficientItems = reviewedItems.filter(
            (item) => item.approvedQuantity > Number(item.currentStock),
          );
          if (insufficientItems.length > 0) {
            await client.query("ROLLBACK");
            return res.status(409).json({
              message: `Estoque insuficiente para aprovar as quantidades informadas: ${insufficientItems
                .map((item) => `${item.name} (disponível: ${item.currentStock})`)
                .join(", ")}. Atualize o estoque e tente novamente.`,
            });
          }

          for (const item of reviewedItems) {
            await client.query(
              `UPDATE requisition_items
                  SET approved_quantity = $3
                WHERE requisition_id = $1 AND material_id = $2`,
              [requisitionId, item.materialId, item.approvedQuantity],
            );
            approvedItemDetails.push({
              materialId: item.materialId,
              name: item.name,
              requestedQuantity: Number(item.quantity),
              approvedQuantity: item.approvedQuantity,
            });

            if (item.approvedQuantity === 0) continue;

            await client.query(
              `UPDATE materials
                  SET current_stock = current_stock - $2,
                      updated_at = now()
                WHERE id = $1`,
              [item.materialId, item.approvedQuantity],
            );
            await recordLotConsumption(
              client,
              item.materialId,
              req.user.id,
              item.approvedQuantity,
              `Requisição #${requisitionId} aprovada${normalizedComment ? `: ${normalizedComment}` : ""}`,
            );
          }

          finalStatus = reviewedItems.every(
            (item) => item.approvedQuantity === Number(item.quantity),
          )
            ? "approved"
            : "partially_approved";
        } else {
          await client.query(
            `UPDATE requisition_items
                SET approved_quantity = 0
              WHERE requisition_id = $1`,
            [requisitionId],
          );
        }

        await client.query(
          `UPDATE requisitions
              SET status = $2,
                  notes = $3,
                  reviewed_by = $4,
                  reviewed_at = now(),
                  updated_at = now()
            WHERE id = $1`,
          [
            requisitionId,
            finalStatus,
            normalizedComment || null,
            req.user.id,
          ],
        );
        await writeAudit(
          client,
          req.user.id,
          `requisitions.${finalStatus}`,
          "requisition",
          requisitionId,
          {
            comment: normalizedComment || null,
            approvedItems: approvedItemDetails,
          },
        );
        await client.query("COMMIT");
        res.json({ id: String(requisitionId), status: finalStatus });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/requisitions/materials",
  requireAuth,
  async (_req, res, next) => {
    try {
      const { rows } = await pool.query(`
        SELECT id::text, name,
               CASE WHEN unit_type = 'size' THEN size ELSE unit END AS unit,
               current_stock AS "currentStock"
          FROM materials
         WHERE active = true
         ORDER BY name, id
      `);
      res.json({ materials: rows });
    } catch (error) {
      next(error);
    }
  },
);

app.get("/api/dashboard", requireAuth, async (req, res, next) => {
  try {
    await processExpiredLots();
    const { rows } = await pool.query(
      `
        SELECT
          (SELECT count(*)::int FROM materials) AS "productCount",
          (
            SELECT count(*)::int
              FROM requisitions
             WHERE status = 'pending'
               AND ($1 <> 'requester' OR requester_id = $2)
          ) AS "pendingRequisitionsCount",
          (
            SELECT count(*)::int
              FROM materials
             WHERE active = true
               AND minimum_stock > 0
               AND current_stock <= minimum_stock
          ) AS "lowStockCount",
          COALESCE(
            (
              SELECT json_agg(json_build_object(
                'id', low_stock.id::text,
                'name', low_stock.name,
                'unit', low_stock.unit,
                'currentStock', low_stock.current_stock,
                'minimumStock', low_stock.minimum_stock,
                'missingQuantity', low_stock.minimum_stock - low_stock.current_stock
              ))
                FROM (
                  SELECT id, name, unit, current_stock, minimum_stock
                    FROM materials
                   WHERE active = true
                     AND minimum_stock > 0
                     AND current_stock <= minimum_stock
                   ORDER BY (minimum_stock - current_stock) DESC, name, id
                   LIMIT 5
                ) AS low_stock
            ),
            '[]'::json
          ) AS "lowStockMaterials",
          COALESCE(
            (
              SELECT json_agg(json_build_object(
                'id', recent.id::text,
                'materialName', recent.material_name,
                'type', recent.type,
                'quantity', recent.quantity,
                'occurredAt', recent.occurred_at,
                'userName', recent.user_name
              ))
                FROM (
                  SELECT sm.id, m.name AS material_name, sm.type, sm.quantity,
                         sm.occurred_at, COALESCE(u.name, 'Sistema') AS user_name
                    FROM stock_movements sm
                    JOIN materials m ON m.id = sm.material_id
                    LEFT JOIN users u ON u.id = sm.user_id
                   WHERE $1 <> 'requester'
                   ORDER BY sm.occurred_at DESC, sm.id DESC
                   LIMIT 6
                ) AS recent
            ),
            '[]'::json
          ) AS "recentMovements"
      `,
      [req.user.role, req.user.id],
    );

    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

app.get("/api/movements", requireAuth, requireStockManager, async (req, res, next) => {
  const { from, to, bucket, timeZone } = req.query;
  const page = Number(req.query.page ?? 1);
  const pageSize = Number(req.query.pageSize ?? 50);
  const validTimestamp = (value) =>
    typeof value === "string" &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString() === value;

  if (!validTimestamp(from) || !validTimestamp(to) || from >= to) {
    return res.status(400).json({ message: "Período inválido para o histórico." });
  }

  if (!["hour", "day", "month"].includes(bucket)) {
    return res.status(400).json({ message: "Agrupamento inválido para o histórico." });
  }

  if (!Number.isSafeInteger(page) || page < 1 || page > 100000) {
    return res.status(400).json({ message: "Página inválida para o histórico." });
  }

  if (!Number.isSafeInteger(pageSize) || pageSize < 1 || pageSize > 1000) {
    return res.status(400).json({ message: "Tamanho de página inválido para o histórico." });
  }

  try {
    new Intl.DateTimeFormat("pt-BR", { timeZone });
  } catch {
    return res.status(400).json({ message: "Fuso horário inválido para o histórico." });
  }

  const values = [from, to];
  const requesterId = req.user.role === "requester" ? req.user.id : null;
  const where = `
    sm.occurred_at >= $1::timestamptz
    AND sm.occurred_at < $2::timestamptz
  `;

  try {
    const [
      summaryResult,
      movementResult,
      bucketResult,
      topExitedResult,
      topRequestedResult,
    ] = await Promise.all([
      pool.query(
        `
          SELECT count(*)::int AS "totalCount",
                 count(*) FILTER (WHERE sm.type = 'entry')::int AS "entryCount",
                 count(*) FILTER (WHERE sm.type IN ('exit', 'expired'))::int AS "exitCount",
                 COALESCE(sum(sm.quantity) FILTER (WHERE sm.type = 'entry'), 0)::float8 AS "entryQuantity",
                 COALESCE(sum(sm.quantity) FILTER (WHERE sm.type IN ('exit', 'expired')), 0)::float8 AS "exitQuantity"
            FROM stock_movements sm
           WHERE ${where}
        `,
        values,
      ),
      pool.query(
        `
          SELECT sm.id::text, m.name AS "materialName",
                 COALESCE(u.name, 'Sistema') AS "userName",
                 ml.lot_number AS "lotNumber",
                 sm.type, sm.quantity, sm.notes,
                 sm.occurred_at AS "occurredAt"
            FROM stock_movements sm
            JOIN materials m ON m.id = sm.material_id
            LEFT JOIN users u ON u.id = sm.user_id
            LEFT JOIN material_lots ml ON ml.id = sm.lot_id
           WHERE ${where}
           ORDER BY sm.occurred_at DESC, sm.id DESC
           LIMIT $3 OFFSET $4
        `,
        [...values, pageSize, (page - 1) * pageSize],
      ),
      pool.query(
        `
          SELECT date_trunc($3, sm.occurred_at AT TIME ZONE $4)::text AS period,
                 COALESCE(sum(sm.quantity) FILTER (WHERE sm.type = 'entry'), 0)::float8 AS "entryQuantity",
                 COALESCE(sum(sm.quantity) FILTER (WHERE sm.type = 'exit'), 0)::float8 AS "exitQuantity"
            FROM stock_movements sm
           WHERE ${where}
           GROUP BY date_trunc($3, sm.occurred_at AT TIME ZONE $4)
           ORDER BY period
        `,
        [...values, bucket, timeZone],
      ),
      pool.query(
        `
          SELECT m.id::text, m.name AS "materialName",
                 sum(sm.quantity)::float8 AS quantity,
                 count(*)::int AS "activityCount"
            FROM stock_movements sm
            JOIN materials m ON m.id = sm.material_id
           WHERE sm.occurred_at >= $1::timestamptz
             AND sm.occurred_at < $2::timestamptz
             AND sm.type IN ('exit', 'expired')
           GROUP BY m.id, m.name
           ORDER BY quantity DESC, m.name, m.id
           LIMIT 10
        `,
        values,
      ),
      pool.query(
        `
          SELECT m.id::text, m.name AS "materialName",
                 sum(ri.quantity)::float8 AS quantity,
                 count(DISTINCT r.id)::int AS "activityCount"
            FROM requisitions r
            JOIN requisition_items ri ON ri.requisition_id = r.id
            JOIN materials m ON m.id = ri.material_id
           WHERE r.created_at >= $1::timestamptz
             AND r.created_at < $2::timestamptz
             AND ($3::bigint IS NULL OR r.requester_id = $3)
           GROUP BY m.id, m.name
           ORDER BY quantity DESC, m.name, m.id
           LIMIT 10
        `,
        [...values, requesterId],
      ),
    ]);

    res.json({
      movements: movementResult.rows,
      summary: summaryResult.rows[0],
      buckets: bucketResult.rows,
      topExited: topExitedResult.rows,
      topRequested: topRequestedResult.rows,
      page,
      pageSize,
    });
  } catch (error) {
    next(error);
  }
});

app.post(
  "/api/requisitions",
  requireAuth,
  async (req, res, next) => {
    if (!["admin", "stock_manager", "requester"].includes(req.user.role)) {
      return res.status(403).json({
        message:
          "Apenas solicitantes, administradores e responsáveis pelo almoxarifado podem criar requisições.",
      });
    }

    const { items } = req.body ?? {};
    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
      return res.status(400).json({
        message: "Adicione entre 1 e 100 produtos à requisição.",
      });
    }

    const normalizedItems = [];
    const seenMaterialIds = new Set();
    for (const item of items) {
      const materialId = Number(item?.materialId);
      const quantity = Number(item?.quantity);
      if (!Number.isSafeInteger(materialId) || materialId <= 0) {
        return res.status(400).json({ message: "Selecione um produto válido." });
      }
      if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        return res.status(400).json({
          message: "A quantidade deve ser um inteiro maior que zero.",
        });
      }
      if (seenMaterialIds.has(materialId)) {
        return res.status(400).json({
          message: "Cada produto pode aparecer apenas uma vez na requisição.",
        });
      }
      seenMaterialIds.add(materialId);
      normalizedItems.push({ materialId, quantity });
    }

    try {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { rows: requesterRows } = req.user.role === "admin"
          ? await client.query(
              `SELECT u.department_id AS "departmentId", d.name AS "departmentName"
                 FROM users u
                 LEFT JOIN departments d ON d.id = u.department_id
                WHERE u.id = $1 AND u.active = true
                FOR SHARE OF u`,
              [req.user.id],
            )
          : await client.query(
              `SELECT u.department_id AS "departmentId", d.name AS "departmentName"
                 FROM users u
                 JOIN departments d ON d.id = u.department_id AND d.active = true
                WHERE u.id = $1 AND u.active = true
                FOR SHARE OF u, d`,
              [req.user.id],
            );
        if (!requesterRows[0]) {
          await client.query("ROLLBACK");
          return res.status(409).json({
            message:
              "Seu usuário precisa estar vinculado a um setor ativo para criar uma requisição.",
          });
        }

        const materialIds = normalizedItems.map((item) => item.materialId);
        const { rows: materials } = await client.query(
          `SELECT id, name,
                  CASE WHEN unit_type = 'size' THEN size ELSE unit END AS unit,
                  current_stock AS "currentStock"
             FROM materials
            WHERE id = ANY($1::bigint[]) AND active = true
            FOR SHARE`,
          [materialIds],
        );
        if (materials.length !== normalizedItems.length) {
          await client.query("ROLLBACK");
          return res.status(400).json({
            message:
              "Um ou mais produtos não estão disponíveis. Atualize a lista e tente novamente.",
          });
        }

        const exceedsStock = normalizedItems.some((item) => {
          const material = materials.find(
            (entry) => String(entry.id) === String(item.materialId),
          );
          return item.quantity > material.currentStock;
        });
        if (exceedsStock) {
          await client.query("ROLLBACK");
          return res.status(409).json({
            message:
              "A quantidade solicitada excede o estoque disponível. Atualize os saldos e tente novamente.",
          });
        }

        const { rows } = await client.query(
          `INSERT INTO requisitions(requester_id, department_id)
           VALUES ($1, $2)
           RETURNING id, status, created_at AS "createdAt"`,
          [req.user.id, requesterRows[0].departmentId],
        );
        const requisition = rows[0];
        for (const item of normalizedItems) {
          await client.query(
            `INSERT INTO requisition_items(requisition_id, material_id, quantity)
             VALUES ($1, $2, $3)`,
            [requisition.id, item.materialId, item.quantity],
          );
        }

        const availability = normalizedItems.map((item) => {
          const material = materials.find(
            (entry) => String(entry.id) === String(item.materialId),
          );
          return {
            materialId: String(material.id),
            name: material.name,
            unit: material.unit,
            requestedQuantity: item.quantity,
            availableQuantity: material.currentStock,
          };
        });
        await writeAudit(
          client,
          req.user.id,
          "requisitions.create",
          "requisition",
          requisition.id,
          {
            itemCount: normalizedItems.length,
            departmentId: requesterRows[0].departmentId
              ? String(requesterRows[0].departmentId)
              : null,
          },
        );
        await client.query("COMMIT");
        res.status(201).json({
          requisition: {
            ...requisition,
            requesterId: req.user.id,
            requesterName: req.user.name,
            departmentName: requesterRows[0].departmentName,
            items: availability,
          },
          availability,
        });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      next(error);
    }
  },
);

// Cadastra um material novo.
app.post(
  "/api/materials",
  requireAuth,
  requireStockManager,
  async (req, res, next) => {
    const body = req.body ?? {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const unitType = body.unit_type;
    const unit = typeof body.unit === "string" ? body.unit.trim() : null;
    const unitAmount = body.unit_amount;
    const size = typeof body.size === "string" ? body.size.trim() : null;
    const perishable = body.perishable;
    const minimumStock = body.minimum_stock;

    if (!name || name.length > 160) {
      return res.status(400).json({
        message: "Informe um nome válido para o material.",
      });
    }

    if (unitType === "measure") {
      if (
        !["kg", "g", "L", "ml"].includes(unit) ||
        typeof unitAmount !== "number" ||
        !Number.isFinite(unitAmount) ||
        unitAmount <= 0
      ) {
        return res.status(400).json({
          message: "Informe uma unidade de medida e um conteúdo válidos.",
        });
      }
    } else if (unitType === "size") {
      if (!["P", "M", "G", "GG", "XG", "XXG"].includes(size)) {
        return res.status(400).json({
          message: "Selecione um tamanho válido para o material.",
        });
      }
    } else {
      return res.status(400).json({
        message: "A classificação do material deve ser measure ou size.",
      });
    }

    if (typeof perishable !== "boolean") {
      return res.status(400).json({
        message: "Informe se o material possui validade.",
      });
    }

    if (!Number.isSafeInteger(minimumStock) || minimumStock < 0) {
      return res.status(400).json({
        message:
          "O estoque mínimo deve ser um número inteiro maior ou igual a zero.",
      });
    }

    try {
      const client = await pool.connect();

      try {
        await client.query("BEGIN");

        const { rows } = await client.query(
          `
        INSERT INTO materials (
          name, description, unit_type, unit, unit_amount, size,
          perishable, minimum_stock
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, name, description, unit_type, unit, unit_amount, size,
                  perishable,
                  current_stock, minimum_stock, active,
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"
      `,
          [
            name,
            description || null,
            unitType,
            unitType === "measure" ? unit : null,
            unitType === "measure" ? unitAmount : null,
            unitType === "size" ? size : null,
            perishable,
            minimumStock,
          ],
        );

        const material = rows[0];

        await writeAudit(
          client,
          req.user.id,
          "materials.create",
          "material",
          material.id,
          { name: material.name },
        );

        await client.query("COMMIT");
        res.status(201).json({ material });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      next(error);
    }
  },
);

app.patch(
  "/api/materials/:id",
  requireAuth,
  requireStockManager,
  async (req, res, next) => {
    const materialId = Number(req.params.id);
    if (!Number.isSafeInteger(materialId) || materialId <= 0) {
      return res.status(400).json({ message: "ID do material inválido." });
    }

    const body = req.body ?? {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    const unitType = body.unit_type;
    const unit = typeof body.unit === "string" ? body.unit.trim() : null;
    const unitAmount = body.unit_amount;
    const size = typeof body.size === "string" ? body.size.trim() : null;
    const perishable = body.perishable;
    const minimumStock = body.minimum_stock;

    if (!name || name.length > 160) {
      return res.status(400).json({
        message: "Informe um nome válido para o material.",
      });
    }

    if (unitType === "measure") {
      if (
        !["kg", "g", "L", "ml"].includes(unit) ||
        typeof unitAmount !== "number" ||
        !Number.isFinite(unitAmount) ||
        unitAmount <= 0
      ) {
        return res.status(400).json({
          message: "Informe uma unidade de medida e um conteúdo válidos.",
        });
      }
    } else if (unitType === "size") {
      if (!["P", "M", "G", "GG", "XG", "XXG"].includes(size)) {
        return res.status(400).json({
          message: "Selecione um tamanho válido para o material.",
        });
      }
    } else {
      return res.status(400).json({
        message: "A classificação do material deve ser measure ou size.",
      });
    }

    if (typeof perishable !== "boolean") {
      return res.status(400).json({
        message: "Informe se o material possui validade.",
      });
    }

    if (!Number.isSafeInteger(minimumStock) || minimumStock < 0) {
      return res.status(400).json({
        message:
          "O estoque mínimo deve ser um número inteiro maior ou igual a zero.",
      });
    }

    try {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { rows } = await client.query(
          `
            UPDATE materials
               SET name = $2,
                   description = $3,
                   unit_type = $4,
                   unit = $5,
                   unit_amount = $6,
                   size = $7,
                   perishable = $8,
                   minimum_stock = $9,
                   updated_at = now()
             WHERE id = $1
         RETURNING id, name, description, unit_type, unit, unit_amount, size,
                   perishable, current_stock, minimum_stock, active,
                   created_at AS "createdAt",
                   updated_at AS "updatedAt"
          `,
          [
            materialId,
            name,
            description || null,
            unitType,
            unitType === "measure" ? unit : null,
            unitType === "measure" ? unitAmount : null,
            unitType === "size" ? size : null,
            perishable,
            minimumStock,
          ],
        );

        if (!rows[0]) {
          await client.query("ROLLBACK");
          return res.status(404).json({ message: "Material não encontrado." });
        }

        await writeAudit(
          client,
          req.user.id,
          "materials.update",
          "material",
          materialId,
          { name },
        );
        await client.query("COMMIT");
        res.json({ material: rows[0] });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      next(error);
    }
  },
);

app.get("/api/materials/:id/lots", requireAuth, async (req, res, next) => {
  const materialId = Number(req.params.id);

  if (!Number.isSafeInteger(materialId) || materialId <= 0) {
    return res.status(400).json({ message: "ID do material inválido." });
  }

  try {
    const { rows } = await pool.query(
      `
        SELECT id, material_id, lot_number, expiration_date, current_quantity
          FROM material_lots
         WHERE material_id = $1
         ORDER BY expiration_date ASC NULLS LAST, id
      `,
      [materialId],
    );

    res.json(rows);
  } catch (error) {
    next(error);
  }
});

// Registra uma entrada ou saída e atualiza o saldo.
app.post(
  "/api/materials/:id/movements",
  requireAuth,
  requireStockManager,
  async (req, res, next) => {
    const materialId = Number(req.params.id);
    const { type, quantity, notes } = req.body ?? {};

    if (!Number.isSafeInteger(materialId) || materialId <= 0) {
      return res.status(400).json({ message: "ID do material inválido." });
    }

    if (!["entry", "exit"].includes(type)) {
      return res.status(400).json({
        message: "Tipo de movimentação inválido. Use entry ou exit.",
      });
    }

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        message: "A quantidade deve ser um número inteiro maior que zero.",
      });
    }

    if (type === "entry") {
      return res.status(400).json({
        message:
          "Registre entradas pela rota /api/materials/entries para informar lote e validade.",
      });
    }

    if (
      notes !== undefined &&
      (typeof notes !== "string" || notes.length > 2000)
    ) {
      return res.status(400).json({ message: "Observação inválida." });
    }

    try {
      if (type === "exit") await processExpiredLots();
      const client = await pool.connect();

      try {
        await client.query("BEGIN");

        // Bloqueia o material durante a operação para evitar conflitos
        // quando duas movimentações ocorrem ao mesmo tempo.
        const found = await client.query(
          "SELECT id, name FROM materials WHERE id = $1 AND active = true FOR UPDATE",
          [materialId],
        );

        if (!found.rows[0]) {
          await client.query("ROLLBACK");
          return res.status(404).json({
            message: "Material não encontrado ou inativo.",
          });
        }

        const update = await client.query(
          `
              UPDATE materials
                 SET current_stock = current_stock - $2,
                     updated_at = now()
               WHERE id = $1 AND current_stock >= $2
               RETURNING id, name, current_stock, minimum_stock, unit
            `,
          [materialId, quantity],
        );

        if (!update.rows[0]) {
          await client.query("ROLLBACK");
          return res.status(400).json({
            message: "Estoque insuficiente para essa saída.",
          });
        }

        const movementNotes =
          typeof notes === "string" && notes.trim() ? notes.trim() : null;
        const movements = await recordLotConsumption(
          client,
          materialId,
          req.user.id,
          quantity,
          movementNotes,
        );

        await writeAudit(
          client,
          req.user.id,
          "stock.exit",
          "material",
          materialId,
          { quantity },
        );

        await client.query("COMMIT");

        res.status(201).json({
          movement: movements[0],
          movements,
          material: update.rows[0],
        });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      next(error);
    }
  },
);

// Consulta o histórico de movimentações de um material.
app.get(
  "/api/materials/:id/movements",
  requireAuth,
  requireStockManager,
  async (req, res, next) => {
  const materialId = Number(req.params.id);

  if (!Number.isSafeInteger(materialId) || materialId <= 0) {
    return res.status(400).json({ message: "ID do material inválido." });
  }

  try {
    const { rows } = await pool.query(
      `
        SELECT sm.id, sm.material_id AS "materialId",
               m.name AS "materialName",
               COALESCE(u.name, 'Sistema') AS "userName",
               ml.lot_number AS "lotNumber",
               sm.type, sm.quantity, sm.notes,
               sm.occurred_at AS "occurredAt"
          FROM stock_movements sm
          JOIN materials m ON m.id = sm.material_id
          LEFT JOIN users u ON u.id = sm.user_id
          LEFT JOIN material_lots ml ON ml.id = sm.lot_id
         WHERE sm.material_id = $1
         ORDER BY sm.occurred_at DESC, sm.id DESC
      `,
      [materialId],
    );

    res.json({ movements: rows });
  } catch (error) {
    next(error);
  }
  },
);

app.get("/api/departments", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id::text, name, description, active,
              created_at AS "createdAt"
         FROM departments
        ORDER BY name, id`,
    );
    res.json({ departments: rows });
  } catch (error) {
    next(error);
  }
});

app.post(
  "/api/departments",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    const body = req.body ?? {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description =
      typeof body.description === "string" ? body.description.trim() : "";
    if (!name || name.length > 50) {
      return res.status(400).json({ message: "Informe um nome de setor válido." });
    }
    if (
      (body.description !== undefined &&
        body.description !== null &&
        typeof body.description !== "string") ||
      description.length > 255
    ) {
      return res.status(400).json({ message: "A descrição deve ter até 255 caracteres." });
    }

    try {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { rows } = await client.query(
          `INSERT INTO departments(name, description)
           VALUES ($1, $2)
           RETURNING id::text, name, description, active,
                     created_at AS "createdAt"`,
          [name, description || null],
        );
        await writeAudit(
          client,
          req.user.id,
          "departments.create",
          "department",
          rows[0].id,
          { name },
        );
        await client.query("COMMIT");
        res.status(201).json({ department: rows[0] });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      next(error);
    }
  },
);

app.patch(
  "/api/departments/:id",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    const departmentId = Number(req.params.id);
    if (!Number.isSafeInteger(departmentId) || departmentId <= 0) {
      return res.status(400).json({ message: "ID do setor inválido." });
    }

    const body = req.body ?? {};
    if (
      body.name !== undefined &&
      (typeof body.name !== "string" ||
        !body.name.trim() ||
        body.name.trim().length > 50)
    ) {
      return res.status(400).json({ message: "Informe um nome de setor válido." });
    }
    if (
      body.description !== undefined &&
      body.description !== null &&
      (typeof body.description !== "string" || body.description.length > 255)
    ) {
      return res.status(400).json({ message: "A descrição deve ter até 255 caracteres." });
    }
    if (body.active !== undefined && typeof body.active !== "boolean") {
      return res.status(400).json({ message: "Status do setor inválido." });
    }
    if (
      body.name === undefined &&
      body.description === undefined &&
      body.active === undefined
    ) {
      return res.status(400).json({ message: "Informe os campos para atualizar." });
    }

    try {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { rows } = await client.query(
          `UPDATE departments
              SET name = COALESCE($2, name),
                  description = CASE WHEN $3 THEN $4 ELSE description END,
                  active = COALESCE($5, active)
            WHERE id = $1
            RETURNING id::text, name, description, active,
                      created_at AS "createdAt"`,
          [
            departmentId,
            body.name?.trim() ?? null,
            body.description !== undefined,
            typeof body.description === "string"
              ? body.description.trim() || null
              : null,
            body.active ?? null,
          ],
        );
        if (!rows[0]) {
          await client.query("ROLLBACK");
          return res.status(404).json({ message: "Setor não encontrado." });
        }
        await writeAudit(
          client,
          req.user.id,
          "departments.update",
          "department",
          departmentId,
          { fields: Object.keys(body) },
        );
        await client.query("COMMIT");
        res.json({ department: rows[0] });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      next(error);
    }
  },
);

app.get("/api/users", requireAuth, requireAdmin, async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${publicUserSelect}
         FROM users
        WHERE removed_at IS NULL
        ORDER BY name, id`,
    );
    res.json({ users: rows.map(safeUser) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/users", requireAuth, requireAdmin, async (req, res, next) => {
  const { name, email, role, password, departmentId = null } = req.body ?? {};
  const normalizedName = typeof name === "string" ? name.trim() : "";
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";
  const allowedRoles = ["admin", "stock_manager", "requester"];
  if (
    !normalizedName ||
    normalizedName.length > 160 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
    normalizedEmail.length > 254
  ) {
    return res.status(400).json({ message: "Nome ou e-mail inválido." });
  }
  if (!allowedRoles.includes(role))
    return res.status(400).json({ message: "Perfil inválido." });
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 200
  ) {
    return res
      .status(400)
      .json({ message: "A senha deve ter entre 8 e 200 caracteres." });
  }
  if (
    departmentId !== null &&
    (!Number.isSafeInteger(Number(departmentId)) || Number(departmentId) <= 0)
  ) {
    return res.status(400).json({ message: "Setor inválido." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query(
        `INSERT INTO users(name, email, role, password_hash, department_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING ${publicUserSelect}`,
        [normalizedName, normalizedEmail, role, passwordHash, departmentId],
      );
      await writeAudit(
        client,
        req.user.id,
        "users.create",
        "user",
        rows[0].id,
        { email: normalizedEmail, role },
      );
      await client.query("COMMIT");
      res.status(201).json({ user: safeUser(rows[0]) });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    next(error);
  }
});

app.patch(
  "/api/users/:id",
  requireAuth,
  requireAdmin,
  async (req, res, next) => {
    const targetId = Number(req.params.id);
    if (!Number.isSafeInteger(targetId) || targetId <= 0)
      return res.status(400).json({ message: "ID inválido." });

    const body = req.body ?? {};
    const allowedRoles = ["admin", "stock_manager", "requester"];
    if (
      body.name !== undefined &&
      (typeof body.name !== "string" ||
        !body.name.trim() ||
        body.name.trim().length > 160)
    ) {
      return res.status(400).json({ message: "Nome inválido." });
    }
    if (
      body.email !== undefined &&
      (typeof body.email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) ||
        body.email.trim().length > 254)
    ) {
      return res.status(400).json({ message: "E-mail inválido." });
    }
    if (body.role !== undefined && !allowedRoles.includes(body.role))
      return res.status(400).json({ message: "Perfil inválido." });
    if (body.active !== undefined && typeof body.active !== "boolean")
      return res.status(400).json({ message: "Status inválido." });
    if (
      body.departmentId !== undefined &&
      body.departmentId !== null &&
      (!Number.isSafeInteger(Number(body.departmentId)) ||
        Number(body.departmentId) <= 0)
    ) {
      return res.status(400).json({ message: "Setor inválido." });
    }
    if (
      body.password !== undefined &&
      (typeof body.password !== "string" ||
        body.password.length < 8 ||
        body.password.length > 200)
    ) {
      return res
        .status(400)
        .json({ message: "A senha deve ter entre 8 e 200 caracteres." });
    }
    if (
      Number(req.user.id) === targetId &&
      (body.role !== undefined || body.active === false)
    ) {
      return res.status(400).json({
        message:
          "Não é permitido alterar o próprio perfil ou desativar a própria conta.",
      });
    }

    try {
      const passwordHash =
        body.password === undefined
          ? undefined
          : await bcrypt.hash(body.password, 12);
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SELECT pg_advisory_xact_lock(947231)");
        const current = await client.query(
          `SELECT ${publicUserSelect}
             FROM users
            WHERE id = $1 AND removed_at IS NULL
            FOR UPDATE`,
          [targetId],
        );
        if (!current.rows[0]) {
          await client.query("ROLLBACK");
          return res.status(404).json({ message: "Usuário não encontrado." });
        }

        const oldUser = current.rows[0];
        const newRole = body.role ?? oldUser.role;
        const newActive = body.active ?? oldUser.active;
        if (
          oldUser.role === "admin" &&
          oldUser.active &&
          (newRole !== "admin" || !newActive)
        ) {
          const { rows } = await client.query(
            "SELECT count(*)::int AS count FROM users WHERE role = 'admin' AND active = true",
          );
          if (rows[0].count <= 1) {
            await client.query("ROLLBACK");
            return res.status(400).json({
              message:
                "O sistema precisa manter pelo menos um administrador ativo.",
            });
          }
        }

        const updated = await client.query(
          `UPDATE users SET
           name = COALESCE($2, name), email = COALESCE($3, email), role = $4,
           active = $5, department_id = CASE WHEN $6 THEN $7 ELSE department_id END,
           password_hash = COALESCE($8, password_hash), updated_at = now()
         WHERE id = $1
         RETURNING ${publicUserSelect}`,
          [
            targetId,
            body.name?.trim() ?? null,
            body.email?.trim().toLowerCase() ?? null,
            newRole,
            newActive,
            body.departmentId !== undefined,
            body.departmentId == null ? null : Number(body.departmentId),
            passwordHash ?? null,
          ],
        );
        const changed = Object.keys(body).filter((key) => key !== "password");
        await writeAudit(
          client,
          req.user.id,
          "users.update",
          "user",
          targetId,
          { fields: changed },
        );
        if (body.password !== undefined)
          await writeAudit(
            client,
            req.user.id,
            "users.password_reset",
            "user",
            targetId,
          );
        await client.query("COMMIT");

        if (!updated.rows[0].active) {
          await pool.query(
            "UPDATE auth_sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL",
            [targetId],
          );
        }
        res.json({ user: safeUser(updated.rows[0]) });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      next(error);
    }
  },
);

app.get("/api/audit", requireAuth, requireAdmin, async (req, res, next) => {
  const requestedLimit = Number(req.query.limit || 100);
  const limit = Number.isSafeInteger(requestedLimit)
    ? Math.min(Math.max(requestedLimit, 1), 250)
    : 100;
  try {
    const { rows } = await pool.query(
      `SELECT a.id, a.actor_id AS "actorId", u.name AS "actorName", a.action,
              a.target_type AS "targetType", a.target_id AS "targetId", a.details,
              a.occurred_at AS "occurredAt"
         FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
        ORDER BY a.occurred_at DESC LIMIT $1`,
      [limit],
    );
    res.json({ events: rows });
  } catch (error) {
    next(error);
  }
});

app.use("/api", (_req, res) =>
  res.status(404).json({ message: "Rota não encontrada." }),
);

app.use((error, _req, res, _next) => {
  if (error.code === "23505")
    return res
      .status(409)
      .json({
        message:
          error.constraint === "departments_name_key"
            ? "Já existe um setor com esse nome."
            : "Já existe um usuário com esse e-mail.",
      });
  if (error.code === "23503")
    return res.status(400).json({ message: "O setor informado não existe." });
  console.error("Erro na API:", error.message);
  res.status(500).json({ message: "Erro interno. Consulte o log da API." });
});

const server = app.listen(port, "127.0.0.1", () => {
  console.log(`API disponível em http://127.0.0.1:${port}`);
});

async function runExpirationProcessing() {
  try {
    const processedLots = await processExpiredLots();
    if (processedLots > 0) {
      console.info(`Baixa automática de validade: ${processedLots} lote(s) processado(s).`);
    }
  } catch (error) {
    console.error("Falha ao processar lotes vencidos:", error.message);
  }
}

const expirationProcessingInterval = setInterval(
  () => void runExpirationProcessing(),
  15 * 60 * 1000,
);
expirationProcessingInterval.unref();
void runExpirationProcessing();

async function shutdown() {
  clearInterval(expirationProcessingInterval);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
