-- Adds lot tracking to databases created before the lot schema was introduced.
-- This is safe for both older databases and fresh installs whose init schema
-- already contains these objects.
CREATE TABLE IF NOT EXISTS material_lots (
    id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    material_id      bigint NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    lot_number       varchar(100) NOT NULL,
    expiration_date  date NOT NULL,
    current_quantity integer NOT NULL DEFAULT 0 CHECK (current_quantity >= 0),
    created_at       timestamptz NOT NULL DEFAULT now(),
    UNIQUE (material_id, lot_number, expiration_date)
);

ALTER TABLE stock_movements
    ADD COLUMN IF NOT EXISTS lot_id bigint REFERENCES material_lots(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_material_lots_expiration
    ON material_lots (material_id, expiration_date);
