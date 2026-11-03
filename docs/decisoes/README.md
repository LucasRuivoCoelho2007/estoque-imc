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

## Decisões que ainda faltam

- Definir os estados das requisições e as regras para aprovar tudo, aprovar parte ou recusar.
- Definir como a entrega dos materiais vai reduzir o saldo do estoque.
- Decidir quais ações administrativas e de estoque devem ficar no histórico de auditoria.
- Definir como serão medidos a compatibilidade, o ajuste a diferentes telas e a facilidade de uso.
