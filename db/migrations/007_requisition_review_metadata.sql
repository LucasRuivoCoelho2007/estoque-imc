ALTER TABLE requisitions
    ADD COLUMN IF NOT EXISTS reviewed_by bigint
        REFERENCES users(id) ON DELETE RESTRICT,
    ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
