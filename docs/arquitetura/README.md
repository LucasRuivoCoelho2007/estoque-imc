# Arquitetura da aplicação

## Visão geral

O Estoque Maria Claro é um sistema Web formado pela interface no navegador, uma API e um banco de dados. Durante o desenvolvimento, a interface e a API são iniciadas separadamente e se comunicam com o PostgreSQL.

```mermaid
flowchart TB
    Pessoa["Usuários<br/>Administrador · Responsável · Solicitante"]
    Web["Frontend Web<br/>React · TypeScript · Vite"]
    API["API HTTP<br/>Node.js · Express"]
    DB[("Banco de dados<br/>PostgreSQL")]
    Pessoa --> Web
    Web -->|JSON e cookie de sessão| API
    API -->|Consultas SQL| DB
```

## Componentes

| Componente | Responsabilidade | Tecnologia | Situação/evidência |
|---|---|---|---|
| Interface Web | Login, navegação, cadastros e consulta do estoque | React, TypeScript, Vite, Ant Design | Código em `src/` |
| API | Verifica acesso, aplica regras e troca dados com o banco | Node.js, Express | Código em `server/index.js` |
| Banco de dados | Guarda usuários, setores, materiais, requisições, lotes e movimentações | PostgreSQL | Estrutura em `db/init/001_schema.sql`; alterações em `db/migrations/` |
| Ambiente local | Inicia o banco e os serviços para desenvolvimento | Docker Compose, npm | Passos no README da raiz |

## Autenticação e acesso

O sistema mantém a sessão por oito horas em um cookie `HttpOnly` com um token JWT. O servidor verifica se a sessão continua válida e se a conta está ativa. Há três perfis: `admin`, `stock_manager` e `requester`. Cada rota protegida verifica quem pode usá-la. As senhas são guardadas como hashes bcrypt. O servidor também usa Helmet e limita as tentativas de login.

## Diagramas de domínio recebidos

![Diagrama de classes fornecido pela equipe](../assets/diagrama-classes-dominio.png)

**Fonte:** diagrama de classes enviado pela equipe. Ele mostra o modelo pensado para o trabalho e pode incluir partes que ainda não existem no banco atual. Para ver as tabelas usadas pelo sistema, consulte o [DER e dicionário de dados](../der/README.md).

## Limites da versão documentada

Não encontramos integração com outros sistemas nem aplicativo para celular. O sistema tem registros de auditoria, mas falta conferir quais ações ficam registradas. Relatórios, aprovação ou recusa e entrega de requisições ainda não foram encontrados no código.
