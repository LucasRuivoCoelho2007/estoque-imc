# Modelo de dados

O DER abaixo representa as tabelas do esquema inicial e das migrações presentes no repositório analisado. Os nomes das tabelas e colunas são os nomes físicos usados no PostgreSQL. O dicionário de dados recebido pela equipe foi preservado em `../assets/`; ele descreve um modelo anterior e contém atributos que não aparecem no esquema vigente.

```mermaid
erDiagram
    departments ||--o{ users : possui
    users ||--o{ requisitions : solicita
    departments ||--o{ requisitions : recebe
    users ||--o{ requisitions : revisa
    requisitions ||--|{ requisition_items : contem
    materials ||--o{ requisition_items : solicitado
    requisitions ||--o{ deliveries : atende
    users ||--o{ deliveries : registra
    materials ||--o{ material_lots : possui
    materials ||--o{ stock_movements : movimenta
    material_lots o|--o{ stock_movements : referencia
    deliveries o|--o{ stock_movements : origina
    users ||--o{ stock_movements : registra
    users ||--o{ auth_sessions : autentica
    users ||--o{ audit_logs : executa
```

## Entidades

- `departments`: setores/departamentos com nome único, descrição opcional e estado ativo.
- `users`: pessoas usuárias, credencial em hash, perfil, estado ativo e vínculo opcional a departamento.
- `materials`: catálogo de materiais, unidade, saldo atual, mínimo e estado ativo.
- `material_lots`: lote e validade de um material, com quantidade não negativa. A combinação de material, número do lote e validade é única.
- `requisitions`: solicitação de um usuário para um departamento, com estado e dados de revisão.
- `requisition_items`: materiais e quantidades positivas solicitadas; material não se repete na mesma requisição.
- `deliveries`: registro de atendimento de uma requisição por responsável, com horário, estado e observações.
- `stock_movements`: entradas, saídas ou ajustes positivos vinculados ao material e ao usuário; entrega e lote são referências opcionais.
- `auth_sessions`: sessões com identificador de token, validade e revogação (migração 002).
- `audit_logs`: eventos de auditoria com autor, ação, alvo, detalhes JSON e data (migração 002).

## Integridade e exclusão

Chaves estrangeiras preservam vínculos históricos com política `RESTRICT`, exceto itens de requisição, que são removidos em cascata com sua requisição. O banco restringe perfis, estados, tipos de movimento e quantidades por `CHECK`. A operação de entrada com lote agrupa alterações em transação.

## Referências

- Esquema: `db/init/001_schema.sql`.
- Migrações: `db/migrations/002_auth_sessions_and_audit.sql` e `db/migrations/003_material_lots.sql`.
- Fontes recebidas: `../assets/dicionario-dados-fonte.xlsx` e `../assets/dicionario-dados-fonte.pdf`.
- O dicionário em [dicionario-de-dados.md](dicionario-de-dados.md) lista os atributos atuais e as restrições relevantes.
