# Dicionário de dados — sugestão alinhada ao esquema versionado

> Proposta de correção documental baseada nos arquivos SQL versionados no commit `b8a7b3f8b97d7c132d410a7f31dba41523c47173`. Não altera nem substitui o original; a aplicação das regras depende da validação da equipe.

Os tipos, campos e restrições abaixo devem ser conferidos nas definições em `db/init/` e `db/migrations/`. `PK` indica chave primária, `FK` chave estrangeira e `UK` unicidade.

## `departments`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do setor |
| name | varchar(120) | Não | UK | Nome único |
| description | text | Sim | — | Descrição |
| active | boolean | Não | Default `true` | Estado do setor |
| created_at | timestamptz | Não | Default `now()` | Data de criação |

## `users`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do usuário |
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
| id | bigint | Não | PK, identity | Identificador do material |
| name | varchar(160) | Não | — | Nome |
| description | text | Sim | — | Descrição opcional |
| unit_type | varchar(20) | Não | CHECK: `measure` ou `size` | Tipo de apresentação |
| unit | varchar(10) | Sim | CHECK condicional | Unidade (`kg`, `g`, `L` ou `ml`) para material por medida |
| unit_amount | numeric(12,3) | Sim | CHECK condicional `> 0` | Quantidade da unidade de medida |
| size | varchar(10) | Sim | CHECK condicional | Tamanho (`P`, `M`, `G`, `GG`, `XG` ou `XXG`) |
| perishable | boolean | Não | Default `false` | Indica se o material é perecível |
| current_stock | integer | Não | Default 0, CHECK `>= 0` | Saldo total atual |
| minimum_stock | integer | Não | Default 0, CHECK `>= 0` | Limite para alerta |
| active | boolean | Não | Default `true` | Estado do material |
| created_at / updated_at | timestamptz | Não | Default `now()` | Datas de criação e atualização |

`materials_presentation_check` exige `unit` e `unit_amount > 0`, com `size IS NULL`, quando `unit_type = 'measure'`; para `unit_type = 'size'`, exige um tamanho permitido e deixa `unit` e `unit_amount` nulos.

## `material_lots`

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do lote |
| material_id | bigint | Não | FK → materials.id, RESTRICT | Material do lote |
| lot_number | varchar(100) | Não | Parte de índice único | Número do lote |
| expiration_date | date | **Sim** | Parte de índice único funcional | Validade; pode ser nula |
| current_quantity | integer | Não | Default 0, CHECK `>= 0` | Quantidade atual do lote |
| created_at | timestamptz | Não | Default `now()` | Data de criação |

O índice `uq_material_lots_material_lot_expiration` impede duplicidade por material, lote e validade. Para comparar valores sem validade, o índice usa `COALESCE(expiration_date, DATE '9999-12-31')`.

## `requisitions`

Criada por `db/migrations/004_requisitions.sql`.

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador da requisição |
| requester_id | bigint | Não | FK → users.id, RESTRICT | Solicitante |
| department_id | bigint | Não | FK → departments.id, RESTRICT | Departamento atendido |
| status | varchar(30) | Não | Default `pending`, CHECK | `pending`, `approved`, `rejected`, `fulfilled` ou `cancelled` |
| notes | text | Sim | — | Observações |
| reviewed_by | bigint | Sim | FK → users.id, RESTRICT | Usuário revisor |
| reviewed_at | timestamptz | Sim | — | Data da revisão |
| created_at / updated_at | timestamptz | Não | Default `now()` | Datas de criação e atualização |

## `requisition_items`

Criada por `db/migrations/004_requisitions.sql`.

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do item |
| requisition_id | bigint | Não | FK → requisitions.id, CASCADE | Requisição |
| material_id | bigint | Não | FK → materials.id, RESTRICT | Material solicitado |
| quantity | integer | Não | CHECK `> 0`; UNIQUE com requisition_id | Quantidade solicitada |

## `stock_movements`

Criada por `db/migrations/003_stock_movements.sql`.

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador da movimentação |
| material_id | bigint | Não | FK → materials.id, RESTRICT | Material movimentado |
| user_id | bigint | Não | FK → users.id, RESTRICT | Usuário operador |
| lot_id | bigint | Sim | FK → material_lots.id, RESTRICT | Lote relacionado |
| occurred_at | timestamptz | Não | Default `now()` | Data/hora da operação |
| type | varchar(20) | Não | CHECK: `entry`, `exit` ou `adjustment` | Tipo da movimentação |
| quantity | integer | Não | CHECK `> 0` | Quantidade movimentada |
| notes | text | Sim | — | Observações |

## `auth_sessions` e `audit_logs`

As tabelas de sessão e auditoria são criadas por `db/migrations/002_auth_sessions_and_audit.sql`. `auth_sessions` usa `token_id` UUID como PK, relaciona-se a `users` por `user_id` e registra `created_at`, `expires_at` e `revoked_at`. `audit_logs` registra `actor_id`, ação, tipo/identificador do alvo, detalhes JSON e instante do evento; `actor_id` pode ser nulo.

## Elemento previsto, mas não localizado no esquema atual

O documento original descrevia uma tabela `deliveries` e uma coluna `delivery_id` em `stock_movements`. Esses elementos não foram localizados em `db/init/001_schema.sql` nem nas migrations 001–004 deste commit. Portanto, não devem ser apresentados como tabelas/colunas existentes sem confirmação ou migration correspondente. A necessidade de persistir entregas permanece **[a confirmar]** com a equipe.

## Fonte de verdade e limite

As definições SQL versionadas descrevem o esquema proposto no repositório. Esta conferência não aplicou as migrations a um PostgreSQL em execução e não confirma o estado de qualquer banco implantado.
