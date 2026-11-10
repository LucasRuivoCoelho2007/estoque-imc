-- Estrutura usada pelo fluxo de criação e consulta de requisições.
-- Referencia os cadastros existentes sem alterá-los.
CREATE TABLE IF NOT EXISTS requisitions (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    requester_id  bigint NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    department_id bigint NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
    status        varchar(30) NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'approved', 'rejected', 'fulfilled', 'cancelled')),
    notes         text,
    reviewed_by   bigint REFERENCES users(id) ON DELETE RESTRICT,
    reviewed_at   timestamptz,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requisition_items (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    requisition_id bigint NOT NULL REFERENCES requisitions(id) ON DELETE CASCADE,
    material_id    bigint NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    quantity       integer NOT NULL CHECK (quantity > 0),
    UNIQUE (requisition_id, material_id)
);

CREATE INDEX IF NOT EXISTS idx_requisitions_requester
    ON requisitions(requester_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_requisitions_status
    ON requisitions(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_requisition_items_material
    ON requisition_items(material_id);
