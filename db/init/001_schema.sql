-- Esquema inicial baseado nos módulos e entidades descritos no ENG SOFT.docx.
-- Scripts em docker-entrypoint-initdb.d rodam apenas quando o volume é criado.

CREATE TABLE departments (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name          varchar(120) NOT NULL UNIQUE,
    description   text,
    active        boolean NOT NULL DEFAULT true,
    created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    department_id   bigint REFERENCES departments(id) ON DELETE RESTRICT,
    name            varchar(160) NOT NULL,
    email           varchar(254) NOT NULL UNIQUE,
    password_hash   text NOT NULL,
    role            varchar(30) NOT NULL CHECK (role IN ('admin', 'stock_manager', 'requester')),
    active          boolean NOT NULL DEFAULT true,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE materials (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name              varchar(160) NOT NULL,
    description       text,
    unit              varchar(30) NOT NULL,
    current_stock     integer NOT NULL DEFAULT 0 CHECK (current_stock >= 0),
    minimum_stock     integer NOT NULL DEFAULT 0 CHECK (minimum_stock >= 0),
    active            boolean NOT NULL DEFAULT true,
    created_at        timestamptz NOT NULL DEFAULT now(),
    updated_at        timestamptz NOT NULL DEFAULT now()
);

-- NOVO: Tabela de Lotes (criada antes de stock_movements para permitir a referência)
CREATE TABLE material_lots (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    material_id bigint NOT NULL
        REFERENCES materials(id) ON DELETE RESTRICT,
    lot_number varchar(100) NOT NULL,
    expiration_date date NOT NULL,
    current_quantity integer NOT NULL DEFAULT 0
        CHECK (current_quantity >= 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (material_id, lot_number, expiration_date)
);

CREATE TABLE requisitions (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    requester_id   bigint NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    department_id  bigint NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    status         varchar(30) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'approved', 'rejected', 'fulfilled', 'cancelled')),
    notes          text,
    reviewed_by    bigint REFERENCES users(id) ON DELETE RESTRICT,
    reviewed_at    timestamptz,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE requisition_items (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    requisition_id    bigint NOT NULL REFERENCES requisitions(id) ON DELETE CASCADE,
    material_id       bigint NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    quantity          integer NOT NULL CHECK (quantity > 0),
    UNIQUE (requisition_id, material_id)
);

CREATE TABLE deliveries (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    requisition_id    bigint NOT NULL REFERENCES requisitions(id) ON DELETE RESTRICT,
    responsible_id    bigint NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    delivered_at      timestamptz NOT NULL DEFAULT now(),
    status            varchar(30) NOT NULL DEFAULT 'completed'
                      CHECK (status IN ('completed', 'partial', 'cancelled')),
    notes             text
);

CREATE TABLE stock_movements (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    material_id       bigint NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    user_id           bigint NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    delivery_id       bigint REFERENCES deliveries(id) ON DELETE RESTRICT,
    lot_id            bigint REFERENCES material_lots(id) ON DELETE RESTRICT, -- NOVO: Vinculação direta com o lote
    occurred_at       timestamptz NOT NULL DEFAULT now(),
    type              varchar(20) NOT NULL CHECK (type IN ('entry', 'exit', 'adjustment')),
    quantity          integer NOT NULL CHECK (quantity > 0),
    notes             text
);

-- Índices para otimização de buscas
CREATE INDEX idx_requisitions_requester ON requisitions(requester_id);
CREATE INDEX idx_requisitions_status ON requisitions(status);
CREATE INDEX idx_stock_movements_material_date ON stock_movements(material_id, occurred_at DESC);
CREATE INDEX idx_stock_movements_delivery ON stock_movements(delivery_id);
CREATE INDEX idx_material_lots_expiration ON material_lots (material_id, expiration_date);