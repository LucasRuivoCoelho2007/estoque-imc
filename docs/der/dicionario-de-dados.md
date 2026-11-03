# Dicionário de dados do esquema atual

Tipos resumidos a partir do PostgreSQL. Todos os IDs são `bigint GENERATED ALWAYS AS IDENTITY`, salvo indicação diferente. `PK` significa chave primária, `FK` chave estrangeira e `UK` restrição única.

## `departments`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK | Identificador do setor |
| name | varchar(120) | Não | UK | Nome único |
| description | text | Sim | — | Descrição |
| active | boolean | Não | Default `true` | Estado do setor |
| created_at | timestamptz | Não | Default `now()` | Data de criação |

## `users`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK | Identificador do usuário |
| department_id | bigint | Sim | FK → departments.id, RESTRICT | Departamento vinculado |
| name | varchar(160) | Não | — | Nome |
| email | varchar(254) | Não | UK | E-mail de acesso |
| password_hash | text | Não | — | Hash bcrypt da senha |
| role | varchar(30) | Não | CHECK | `admin`, `stock_manager` ou `requester` |
| active | boolean | Não | Default `true` | Estado da conta |
| created_at / updated_at | timestamptz | Não | Default `now()` | Datas de criação e atualização |

## `materials`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK | Identificador do material |
| name | varchar(160) | Não | — | Nome |
| description | text | Sim | — | Descrição opcional |
| unit | varchar(30) | Não | — | Unidade de medida |
| current_stock | integer | Não | Default 0, CHECK >= 0 | Saldo total atual |
| minimum_stock | integer | Não | Default 0, CHECK >= 0 | Limite para alerta |
| active | boolean | Não | Default `true` | Estado do material |
| created_at / updated_at | timestamptz | Não | Default `now()` | Datas de criação e atualização |

## `material_lots`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK | Identificador do lote |
| material_id | bigint | Não | FK → materials.id, RESTRICT | Material do lote |
| lot_number | varchar(100) | Não | UK composta | Número do lote |
| expiration_date | date | Não | UK composta | Validade do lote |
| current_quantity | integer | Não | Default 0, CHECK >= 0 | Quantidade atual do lote |
| created_at | timestamptz | Não | Default `now()` | Data de criação |

Restrição única composta: `(material_id, lot_number, expiration_date)`.

## `requisitions`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK | Identificador da requisição |
| requester_id | bigint | Não | FK → users.id, RESTRICT | Solicitante |
| department_id | bigint | Não | FK → departments.id, RESTRICT | Departamento atendido |
| status | varchar(30) | Não | Default `pending`, CHECK | `pending`, `approved`, `rejected`, `fulfilled` ou `cancelled` |
| notes | text | Sim | — | Observações |
| reviewed_by | bigint | Sim | FK → users.id, RESTRICT | Usuário revisor |
| reviewed_at | timestamptz | Sim | — | Data da revisão |
| created_at / updated_at | timestamptz | Não | Default `now()` | Datas de criação e atualização |

## `requisition_items`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK | Identificador do item |
| requisition_id | bigint | Não | FK → requisitions.id, CASCADE | Requisição |
| material_id | bigint | Não | FK → materials.id, RESTRICT | Material solicitado |
| quantity | integer | Não | CHECK > 0; UNIQUE com requisition_id | Quantidade solicitada |

## `deliveries`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK | Identificador da entrega |
| requisition_id | bigint | Não | FK → requisitions.id, RESTRICT | Requisição atendida |
| responsible_id | bigint | Não | FK → users.id, RESTRICT | Responsável |
| delivered_at | timestamptz | Não | Default `now()` | Data/hora da entrega |
| status | varchar(30) | Não | Default `completed`, CHECK | `completed`, `partial` ou `cancelled` |
| notes | text | Sim | — | Observações |

## `stock_movements`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK | Identificador da movimentação |
| material_id | bigint | Não | FK → materials.id, RESTRICT | Material movimentado |
| user_id | bigint | Não | FK → users.id, RESTRICT | Usuário operador |
| delivery_id | bigint | Sim | FK → deliveries.id, RESTRICT | Entrega relacionada, quando houver |
| lot_id | bigint | Sim | FK → material_lots.id, RESTRICT | Lote relacionado, quando houver |
| occurred_at | timestamptz | Não | Default `now()` | Data/hora da operação |
| type | varchar(20) | Não | CHECK | `entry`, `exit` ou `adjustment` |
| quantity | integer | Não | CHECK > 0 | Quantidade movimentada |
| notes | text | Sim | — | Observações |

## Tabelas de sessão e auditoria

### `auth_sessions`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| token_id | uuid | Não | PK | Identificador da sessão associado ao token |
| user_id | bigint | Não | FK → users.id, RESTRICT | Usuário autenticado |
| created_at | timestamptz | Não | Default `now()` | Criação da sessão |
| expires_at | timestamptz | Não | — | Expiração da sessão |
| revoked_at | timestamptz | Sim | — | Revogação, quando encerrada |

### `audit_logs`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do evento |
| actor_id | bigint | Sim | FK → users.id, RESTRICT | Usuário que executou a ação |
| action | varchar(80) | Não | — | Código da ação |
| target_type | varchar(80) | Não | — | Tipo do registro afetado |
| target_id | varchar(100) | Sim | — | Identificador do alvo |
| details | jsonb | Não | Default `{}` | Detalhes estruturados da ação |
| occurred_at | timestamptz | Não | Default `now()` | Data/hora do evento |

As duas tabelas foram adicionadas pela migração `002_auth_sessions_and_audit.sql`. A migração também cria índices para consultas de sessão por usuário, eventos por data/ator e e-mail de usuário sem distinção de maiúsculas/minúsculas.

## Fonte de verdade

O esquema e as migrações versionados em `db/` são a fonte de verdade para a versão do banco. A planilha e o PDF originais em `assets/` foram preservados como referências acadêmicas e não correspondem integralmente ao modelo atual.
