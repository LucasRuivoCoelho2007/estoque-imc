CREATE TABLE materials (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name varchar(160) NOT NULL,
    description text,

    -- Classificação da apresentação do material
    unit_type varchar(20) NOT NULL
        CHECK (unit_type IN ('measure', 'size')),

    -- Para materiais vendidos por medida
    unit varchar(10),
    unit_amount numeric(12,3),

    -- Para materiais classificados por tamanho
    size varchar(10),

    -- Indica se o material possui validade
    perishable boolean NOT NULL DEFAULT false,

    current_stock integer NOT NULL DEFAULT 0
        CHECK (current_stock >= 0),

    minimum_stock integer NOT NULL DEFAULT 0
        CHECK (minimum_stock >= 0),

    active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT materials_presentation_check CHECK (
        (
            unit_type = 'measure'
            AND unit IN ('kg', 'g', 'L', 'ml')
            AND unit_amount > 0
            AND size IS NULL
        )
        OR
        (
            unit_type = 'size'
            AND size IN ('P', 'M', 'G', 'GG', 'XG', 'XXG')
            AND unit IS NULL
            AND unit_amount IS NULL
        )
    )
);

CREATE TABLE material_lots (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    material_id bigint NOT NULL
        REFERENCES materials(id) ON DELETE RESTRICT,

    lot_number varchar(100) NOT NULL,
    expiration_date date,

    current_quantity integer NOT NULL DEFAULT 0
        CHECK (current_quantity >= 0),

    created_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT material_lots_expiration_check
        CHECK (expiration_date IS NULL OR expiration_date >= DATE '0001-01-01')
);

CREATE UNIQUE INDEX uq_material_lots_material_lot_expiration
ON material_lots (
    material_id,
    lot_number,
    (COALESCE(expiration_date, DATE '9999-12-31'))
);

CREATE INDEX idx_material_lots_expiration
ON material_lots (material_id, expiration_date);