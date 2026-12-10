ALTER TABLE requisitions
    DROP CONSTRAINT IF EXISTS requisitions_status_check;

ALTER TABLE requisitions
    ADD CONSTRAINT requisitions_status_check
    CHECK (status IN (
        'pending',
        'approved',
        'partially_approved',
        'rejected',
        'fulfilled',
        'cancelled'
    ));

ALTER TABLE requisition_items
    ADD COLUMN IF NOT EXISTS approved_quantity integer NOT NULL DEFAULT 0;

UPDATE requisition_items ri
   SET approved_quantity = ri.quantity
  FROM requisitions r
 WHERE r.id = ri.requisition_id
   AND r.status IN ('approved', 'fulfilled');

ALTER TABLE requisition_items
    DROP CONSTRAINT IF EXISTS requisition_items_approved_quantity_check;

ALTER TABLE requisition_items
    ADD CONSTRAINT requisition_items_approved_quantity_check
    CHECK (approved_quantity >= 0 AND approved_quantity <= quantity);

ALTER TABLE stock_movements
    DROP CONSTRAINT IF EXISTS stock_movements_type_check;

ALTER TABLE stock_movements
    ADD CONSTRAINT stock_movements_type_check
    CHECK (type IN ('entry', 'exit', 'adjustment', 'expired'));

ALTER TABLE stock_movements
    ALTER COLUMN user_id DROP NOT NULL;
