ALTER TABLE users
    ADD COLUMN removed_at timestamptz;

ALTER TABLE users
    ADD CONSTRAINT users_removed_must_be_inactive
    CHECK (removed_at IS NULL OR active = false);
