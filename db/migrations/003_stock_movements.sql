CREATE TABLE IF NOT EXISTS stock_movements (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    material_id bigint NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    user_id     bigint NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    lot_id      bigint REFERENCES material_lots(id) ON DELETE RESTRICT,
    occurred_at timestamptz NOT NULL DEFAULT now(),
    type        varchar(20) NOT NULL CHECK (type IN ('entry', 'exit', 'adjustment')),
    quantity    integer NOT NULL CHECK (quantity > 0),
    notes       text
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_material_date
    ON stock_movements(material_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_stock_movements_lot
    ON stock_movements(lot_id);
