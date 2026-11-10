CREATE TABLE requisitions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    requester_id bigint NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    department_id bigint REFERENCES departments(id) ON DELETE RESTRICT,
    status varchar(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'fulfilled', 'cancelled')),
    notes varchar(1000),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_requisitions_requester_date
    ON requisitions(requester_id, created_at DESC);

CREATE TABLE requisition_items (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    requisition_id bigint NOT NULL REFERENCES requisitions(id) ON DELETE CASCADE,
    material_id bigint NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    material_name varchar(160) NOT NULL,
    unit varchar(10),
    quantity integer NOT NULL CHECK (quantity > 0),
    UNIQUE (requisition_id, material_id)
);
