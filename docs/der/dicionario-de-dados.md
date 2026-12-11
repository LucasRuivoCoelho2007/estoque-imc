# Dicionário de dados conforme a monografia

Este documento reproduz a estrutura descrita nos Quadros 12 a 20 da versão atual da monografia (pp. 38–42). Os nomes físicos de tabelas e colunas permanecem em inglês, como no esquema apresentado. Esta versão acompanha a monografia e não substitui a conferência do esquema executável em `db/`.

`PK` indica chave primária, `FK` chave estrangeira e `UK` restrição de unicidade. Todos os identificadores são `bigint` gerados automaticamente, salvo indicação diferente.

## `departments` — Setor

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do setor |
| name | varchar(120) | Não | UK | Nome do setor |
| description | text | Sim | — | Descrição do setor |
| active | boolean | Não | Default `true` | Indica se o setor está ativo |
| created_at | timestamptz | Não | Default `now()` | Data e hora de criação |

## `users` — Usuário

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do usuário |
| department_id | bigint | Sim | FK → `departments.id` | Setor associado |
| name | varchar(160) | Não | — | Nome do usuário |
| email | varchar(254) | Não | UK; índice único sem distinção entre maiúsculas e minúsculas | E-mail de acesso |
| password_hash | text | Não | — | Hash da senha |
| role | varchar(30) | Não | `admin`, `stock_manager` ou `requester` | Perfil de acesso |
| active | boolean | Não | Default `true` | Indica se a conta está ativa |
| created_at | timestamptz | Não | Default `now()` | Data e hora de criação |
| updated_at | timestamptz | Não | Default `now()` | Data e hora da última atualização |

## `materials` — Material

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do material gerado automaticamente |
| name | varchar(160) | Não | — | Nome do material |
| description | text | Sim | — | Descrição complementar |
| unit_type | varchar(20) | Não | `measure` ou `size` | Tipo de apresentação |
| unit | varchar(10) | Sim | Nulo quando `unit_type = 'size'` | Unidade de medida: `kg`, `g`, `L` ou `ml` |
| unit_amount | numeric(12,3) | Sim | Maior que zero para `measure`; nulo para `size` | Quantidade por unidade de medida |
| size | varchar(10) | Sim | `P`, `M`, `G`, `GG`, `XG` ou `XXG`; nulo para `measure` | Tamanho do material |
| perishable | boolean | Não | Default `false` | Indica se o material é perecível; a validade é registrada no lote |
| current_stock | integer | Não | Default `0`; `>= 0` | Saldo total atual |
| minimum_stock | integer | Não | Default `0`; `>= 0` | Saldo mínimo para alerta |
| active | boolean | Não | Default `true` | Indica se o material está ativo |
| created_at | timestamptz | Não | Default `now()` | Data e hora de criação |
| updated_at | timestamptz | Não | Default `now()` | Data e hora da última atualização |

## `material_lots` — Lote

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do lote |
| material_id | bigint | Não | FK → `materials.id`, `DELETE RESTRICT` | Material associado ao lote |
| lot_number | varchar(100) | Não | — | Número do lote |
| expiration_date | date | Sim | — | Data de validade; obrigatória na entrada de materiais perecíveis |
| current_quantity | integer | Não | Default `0`; `>= 0` | Quantidade atual do lote |
| created_at | timestamptz | Não | Default `now()` | Data e hora de criação |

A validade pertence a `material_lots`, não a `materials`.

## `requisitions` — Requisição

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador da requisição |
| requester_id | bigint | Não | FK → `users.id` | Usuário solicitante |
| department_id | bigint | Sim | FK → `departments.id` | Setor relacionado |
| status | varchar(30) | Não | Default `pending`; `pending`, `approved`, `rejected`, `fulfilled` ou `cancelled` | Estado da requisição |
| notes | text | Sim | — | Comentário associado à revisão |
| reviewed_by | bigint | Sim | FK → `users.id` | Usuário que registrou a decisão |
| reviewed_at | timestamptz | Sim | — | Data e hora da revisão |
| created_at | timestamptz | Não | Default `now()` | Data e hora de criação |
| updated_at | timestamptz | Não | Default `now()` | Data e hora da última atualização |

## `requisition_items` — ItemRequisição

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do item da requisição |
| requisition_id | bigint | Não | FK → `requisitions.id` | Requisição associada |
| material_id | bigint | Não | FK → `materials.id` | Material solicitado |
| quantity | integer | Não | `> 0`; combinação única com `requisition_id` | Quantidade solicitada |

Não há campo de quantidade aprovada, pois a aprovação parcial não integra o escopo institucional documentado.

## `stock_movements` — Movimentação de estoque

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador da movimentação |
| material_id | bigint | Não | FK → `materials.id` | Material movimentado |
| user_id | bigint | Não | FK → `users.id` | Usuário responsável pela operação |
| lot_id | bigint | Sim | FK → `material_lots.id` | Lote associado, quando informado |
| occurred_at | timestamptz | Não | Default `now()` | Data e hora da movimentação |
| type | varchar(20) | Não | `entry`, `exit` ou `adjustment` | Tipo de movimentação |
| quantity | integer | Não | `> 0` | Quantidade movimentada |
| notes | text | Sim | — | Observação ou justificativa |

## `auth_sessions` — Sessão de autenticação

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| token_id | uuid | Não | PK | Identificador da sessão associado ao token |
| user_id | bigint | Não | FK → `users.id`, `DELETE RESTRICT` | Usuário associado |
| created_at | timestamptz | Não | Default `now()` | Data e hora de criação da sessão |
| expires_at | timestamptz | Não | — | Data e hora de expiração |
| revoked_at | timestamptz | Sim | — | Data e hora de revogação |

## `audit_logs` — Registro de auditoria

| Coluna | Tipo | Nulo? | Chave/restrição | Descrição |
|---|---|---|---|---|
| id | bigint | Não | PK, identity | Identificador do registro |
| actor_id | bigint | Sim | FK → `users.id`, `DELETE RESTRICT` | Usuário que realizou a ação |
| action | varchar(80) | Não | — | Ação registrada |
| target_type | varchar(80) | Não | — | Tipo de entidade afetada |
| target_id | varchar(100) | Sim | — | Identificador do registro afetado |
| details | jsonb | Não | Default `{}` | Detalhes em formato JSON |
| occurred_at | timestamptz | Não | Default `now()` | Data e hora do evento |

## Referência

- Monografia atual, Quadros 12 a 20, páginas 38 a 42.
- A estrutura executável deve ser conferida em `db/init/` e `db/migrations/` antes de usar este arquivo como documentação do banco implantado.
