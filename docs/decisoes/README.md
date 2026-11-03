# Decisões e convenções técnicas

Este registro descreve escolhas observadas na implementação. Onde a motivação não está documentada, o texto registra a tecnologia e o comportamento, sem atribuir uma justificativa não confirmada à equipe.

## DEC-001 — Interface Web e API separadas

- **Estado:** em uso.
- **Decisão observada:** frontend React/TypeScript servido pelo Vite e API HTTP em Express/Node.js.
- **Evidência:** `package.json`, `src/` e `server/`.
- **Consequência:** interface e API são iniciadas em processos separados no ambiente de desenvolvimento.

## DEC-002 — PostgreSQL com migrações versionadas

- **Estado:** em uso.
- **Decisão observada:** persistir dados em PostgreSQL; esquema inicial em `db/init/` e alterações posteriores em `db/migrations/`.
- **Evidência:** `compose.yaml`, `scripts/migrate.js` e `db/`.
- **Consequência:** banco local utiliza volume Docker; as migrações precisam acompanhar evoluções estruturais.

## DEC-003 — Perfis de acesso

- **Estado:** em uso.
- **Decisão observada:** perfis `admin`, `stock_manager` e `requester`, aplicados às rotas protegidas.
- **Evidência:** restrição `CHECK` em `users.role` e middleware de autorização em `server/index.js`.

## DEC-004 — Entradas de estoque associadas a lote e validade

- **Estado:** implementado para entradas.
- **Decisão observada:** uma entrada registra material, lote, validade, saldo do lote e movimento; alterações correlatas são feitas em transação.
- **Evidência:** rota `POST /api/materials/entries` e tabela `material_lots`.

## Pendências para formalização

- Definir e documentar transições de estado e regras de aprovação parcial/recusa de requisições.
- Definir a política de saída e baixa de estoque associada à entrega.
- Confirmar a cobertura esperada da trilha de auditoria para cada operação administrativa e de estoque.
- Formalizar objetivos mensuráveis de compatibilidade, responsividade e usabilidade a partir dos requisitos acadêmicos.
