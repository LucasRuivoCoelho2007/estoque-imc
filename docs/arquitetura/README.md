# Arquitetura da aplicação

## Visão geral

O Estoque Maria Claro é uma aplicação Web de três partes: interface no navegador, API HTTP e banco relacional. A interface e a API são executadas como processos separados durante o desenvolvimento; ambos acessam a mesma API e banco PostgreSQL.

```mermaid
flowchart LR
    Pessoa[Administrador, responsável ou solicitante]
    Web[Frontend React e TypeScript<br/>Vite]
    API[API HTTP<br/>Node.js e Express]
    DB[(PostgreSQL)]
    Pessoa --> Web
    Web -->|JSON e cookie de sessão| API
    API -->|consultas SQL| DB
```

## Componentes

| Componente | Responsabilidade | Tecnologia | Situação/evidência |
|---|---|---|---|
| Interface Web | Login, navegação, gestão de dados e visualização de estoque | React, TypeScript, Vite, Ant Design | Implementada em `src/` |
| API | Autenticação, autorização, validação de entradas e acesso a dados | Node.js, Express | Implementada em `server/index.js` |
| Persistência | Cadastro de usuários, departamentos, materiais, requisições, lotes e movimentações | PostgreSQL | Esquema em `db/init/001_schema.sql`, evoluções em `db/migrations/` |
| Ambiente local | Inicialização do banco e serviços de desenvolvimento | Docker Compose, npm | Instruções no README da raiz |

## Autenticação e acesso

A sessão usa um JWT em cookie `HttpOnly`, com duração de oito horas. O servidor verifica token, sessão não revogada e usuário ativo. Os perfis registrados são `admin`, `stock_manager` e `requester`; rotas administrativas e de estoque aplicam verificações de perfil. Senhas são comparadas com hashes bcrypt. O servidor utiliza Helmet e limitação de tentativas na rota de login.

## Diagramas de domínio recebidos

![Diagrama de classes fornecido pela equipe](../assets/diagrama-classes-dominio.png)

**Fonte:** diagrama de classes fornecido pela equipe. Ele representa o modelo conceitual do trabalho acadêmico e inclui entidades/funções pretendidas que podem diferir do esquema PostgreSQL atual. Para a estrutura persistida vigente, consulte o [DER e dicionário de dados](../der/README.md).

## Limites da versão documentada

Não foi identificada integração externa ou cliente móvel. O registro de auditoria está presente, mas a cobertura de auditoria deve ser conferida por operação. Relatórios, aprovação/recusa e entrega de requisições permanecem como lacunas em relação ao escopo acadêmico.
