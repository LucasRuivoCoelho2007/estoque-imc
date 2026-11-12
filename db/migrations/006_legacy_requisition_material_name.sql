DO $$
BEGIN
    IF EXISTS (
        SELECT 1
          FROM information_schema.columns
         WHERE table_schema = current_schema()
           AND table_name = 'requisition_items'
           AND column_name = 'material_name'
    ) THEN
        ALTER TABLE requisition_items
            ALTER COLUMN material_name DROP NOT NULL;
    END IF;
END
$$;
