CREATE INDEX IF NOT EXISTS idx_stock_movements_occurred_at
    ON stock_movements(occurred_at DESC);
