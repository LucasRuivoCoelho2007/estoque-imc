ALTER TABLE materials
    ADD COLUMN IF NOT EXISTS unit_type varchar(20),
    ADD COLUMN IF NOT EXISTS unit_amount numeric(12,3),
    ADD COLUMN IF NOT EXISTS size varchar(10),
    ADD COLUMN IF NOT EXISTS perishable boolean NOT NULL DEFAULT false;

DO $$
DECLARE
    unsupported_units text;
BEGIN
    SELECT string_agg(DISTINCT COALESCE(unit, '<NULL>'), ', ')
      INTO unsupported_units
      FROM materials
     WHERE unit_type IS NULL
       AND (unit IS NULL OR unit NOT IN ('kg', 'g', 'L', 'ml'));

    IF unsupported_units IS NOT NULL THEN
        RAISE EXCEPTION
            'Não foi possível migrar materiais: unidades antigas não reconhecidas: %. Revise esses valores antes de aplicar a migração.',
            unsupported_units;
    END IF;
END
$$;

UPDATE materials
   SET unit_type = 'measure',
       unit_amount = COALESCE(unit_amount, 1),
       size = NULL
 WHERE unit_type IS NULL;

UPDATE materials
   SET perishable = false
 WHERE perishable IS NULL;

ALTER TABLE materials
    ALTER COLUMN unit_type SET NOT NULL,
    ALTER COLUMN unit SET DATA TYPE varchar(10),
    ALTER COLUMN unit DROP NOT NULL,
    ALTER COLUMN perishable SET DEFAULT false,
    ALTER COLUMN perishable SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
          FROM pg_constraint
         WHERE conrelid = 'materials'::regclass
           AND conname = 'materials_presentation_check'
    ) THEN
        ALTER TABLE materials
            ADD CONSTRAINT materials_presentation_check CHECK (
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
            );
    END IF;
END
$$;

ALTER TABLE material_lots
    ALTER COLUMN expiration_date DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_material_lots_material_lot_expiration
    ON material_lots (
        material_id,
        lot_number,
        (COALESCE(expiration_date, DATE '9999-12-31'))
    );
