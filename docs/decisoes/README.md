# Decisões e convenções técnicas

Esta página registra escolhas que aparecem no código. Quando o motivo não está escrito, ela descreve o que foi usado sem inventar uma explicação.

## DEC-001 — Interface Web e API separadas

- **Estado:** em uso.
- **Escolha atual:** interface em React/TypeScript servida pelo Vite e API em Express/Node.js.
- **Evidência:** `package.json`, `src/` e `server/`.
- **Efeito:** durante o desenvolvimento, a interface e a API são iniciadas separadamente.

## DEC-002 — PostgreSQL com migrações versionadas

- **Estado:** em uso.
- **Escolha atual:** guardar os dados no PostgreSQL. O esquema inicial fica em `db/init/` e as mudanças ficam em `db/migrations/`.
- **Evidência:** `compose.yaml`, `scripts/migrate.js` e `db/`.
- **Efeito:** o banco local usa um volume Docker. Mudanças na estrutura do banco devem ser registradas como migrações.

## DEC-003 — Perfis de acesso

- **Estado:** em uso.
- **Escolha atual:** os perfis `admin`, `stock_manager` e `requester` controlam o acesso às funções protegidas.
- **Evidência:** restrição `CHECK` em `users.role` e middleware de autorização em `server/index.js`.

## DEC-004 — Entradas de estoque associadas a lote e validade

- **Estado:** implementado para entradas.
- **Escolha atual:** cada entrada registra material, lote, validade, quantidade e movimentação. O sistema salva essas mudanças juntas.
- **Evidência:** rota `POST /api/materials/entries` e tabela `material_lots`.

## DEC-005 — Análise de requisições

- **Estado:** em uso.
- **Escolha atual:** `admin` e `stock_manager` podem analisar requisições pendentes. A decisão é aprovar todos os itens e quantidades solicitados ou recusar.
- **Efeito:** antes de aprovar, o sistema verifica se todos os materiais estão ativos e se há saldo suficiente. A aprovação atualiza o estado, baixa o estoque, consome lotes por FEFO e registra as movimentações em uma única transação. Se a validação falhar, a requisição permanece pendente e o estoque não é alterado. A recusa registra a decisão sem alterar o estoque.
- **Evidência:** rota `POST /api/requisitions/:id/review`, middleware `requireStockManager` e função `recordLotConsumption` em `server/index.js`.

## Decisões que ainda faltam

- Decidir quais ações administrativas e de estoque devem ficar no histórico de auditoria.
- Definir como serão medidos a compatibilidade, o ajuste a diferentes telas e a facilidade de uso.
