-- Cria as tabelas referenciadas pelas migrações 002 e 003.
-- A migração 004 é mantida para preservar o histórico das instalações existentes.
CREATE TABLE IF NOT EXISTS departments (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        varchar(120) NOT NULL UNIQUE,
    description text,
    active      boolean NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
    id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    department_id bigint REFERENCES departments(id) ON DELETE RESTRICT,
    name          varchar(160) NOT NULL,
    email         varchar(254) NOT NULL UNIQUE,
    password_hash text NOT NULL,
    role          varchar(30) NOT NULL CHECK (role IN ('admin', 'stock_manager', 'requester')),
    active        boolean NOT NULL DEFAULT true,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now()
);
