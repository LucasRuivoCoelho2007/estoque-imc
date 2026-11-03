# Modelo de dados

O diagrama abaixo mostra as tabelas encontradas no esquema inicial e nas migrações do projeto. Os nomes são os mesmos usados no PostgreSQL. O dicionário de dados enviado pela equipe está em `../assets/`; ele mostra uma versão anterior do banco e tem alguns campos que não existem no esquema atual.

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

## Regras dos dados

As chaves estrangeiras mantêm os vínculos entre os registros. O banco impede a exclusão de alguns registros que ainda têm relações; itens de uma requisição são removidos junto com ela. Também limita os perfis, estados, tipos de movimentação e quantidades aceitos. Ao registrar uma entrada por lote, o sistema salva as mudanças juntas.

## Referências

- Esquema: `db/init/001_schema.sql`.
- Migrações: `db/migrations/002_auth_sessions_and_audit.sql` e `db/migrations/003_material_lots.sql`.
- Fontes recebidas: `../assets/dicionario-dados-fonte.xlsx` e `../assets/dicionario-dados-fonte.pdf`.
- O [dicionário de dados](dicionario-de-dados.md) lista os campos e as regras do banco atual.
