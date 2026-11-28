# Estoque Maria Claro

Sistema web para controle de materiais e requisições do almoxarifado.

## Pré-requisitos

- Node.js instalado
- Docker Desktop instalado e em execução

## Primeira execução

Execute estes passos uma vez na pasta do projeto.

### 1. Configure as variáveis locais

No Prompt de Comando (CMD), copie o arquivo de exemplo:

```cmd
if not exist .env copy .env.example .env
```

Se o arquivo `.env` já existir, mantenha-o para preservar suas configurações.

Se `JWT_SECRET` ainda estiver com o valor de exemplo, gere um segredo para a sessão da aplicação:

```cmd
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copie o valor exibido e substitua `JWT_SECRET` no arquivo `.env` por esse valor. Esse segredo é local e não deve ser compartilhado.

### 2. Inicie o PostgreSQL

Abra o Docker Desktop e espere ele indicar que está em execução. Então inicie o banco:

```cmd
docker compose up -d db
docker compose ps
```

Na saída, aguarde o serviço `db` ficar `healthy`.

### 3. Instale as dependências e prepare o banco

Como o projeto possui o arquivo `package-lock.json`, use `npm ci` no CMD para instalar as versões registradas sem modificar o arquivo. Em seguida, aplique as migrações pendentes com `npm run db:migrate`.

```cmd
npm ci
npm run db:migrate
```

O migrador registra em `schema_migrations` os arquivos já executados e aplica somente os ainda não registrados. Ao atualizar o projeto, execute novamente `npm run db:migrate` antes de iniciar a API. Quando não há migrações pendentes, a execução termina sem listar novos arquivos aplicados.

### 4. Crie o primeiro administrador localmente

Para desenvolvimento local, use este comando para criar o admin automaticamente sem preencher o formulário:

```cmd
set "ADMIN_NAME=Admin Local"
set "ADMIN_EMAIL=admin@local.test"
set "ADMIN_PASSWORD=12345678"
npm run admin:create:auto
```

Se preferir, também é possível criar manualmente:

```cmd
npm run admin:create
```

O comando manual solicita os dados do primeiro administrador. Execute apenas um dos comandos de criação e use-o somente para cadastrar o primeiro administrador; novos usuários são cadastrados depois pela tela **Administração > Usuários**.

Se uma tentativa anterior mostrou `relation "users" does not exist`, execute `npm run db:migrate` e tente novamente; não é necessário apagar o banco ou recriar o volume do Docker.

## Iniciar o sistema

Use dois terminais abertos na pasta do projeto. Mantenha ambos em execução enquanto usar o sistema.

No primeiro terminal, inicie a API:

```cmd
npm run dev:api
```

No segundo terminal, inicie o frontend:

```cmd
npm run dev
```

Abra no navegador o endereço local exibido pelo Vite, normalmente `http://localhost:5173`.

## Acessar o banco de dados

Para abrir o terminal SQL do PostgreSQL:

```cmd
docker compose exec db psql -U estoque_app -d estoque
```

No `psql`, use `\dt` para listar as tabelas e `\q` para sair.

## Parar ou reiniciar

- Para parar a aplicação, pressione `Ctrl+C` nos terminais da API e do frontend.
- Para parar o PostgreSQL mantendo os dados, execute `docker compose down`.
- Para iniciar o PostgreSQL novamente, execute `docker compose up -d db`.

**Atenção:** `docker compose down -v` apaga o volume e todos os dados locais do banco.

## Banco e backend

O PostgreSQL é executado localmente em um container Docker. Os dados ficam no volume `postgres_data` e continuam lá depois que o container é parado. O arquivo `db/init/001_schema.sql` prepara as tabelas na criação inicial do volume; alterações posteriores no esquema são aplicadas por migrações com `npm run db:migrate`.

Ao atualizar uma instalação existente, execute `npm run db:migrate` antes de iniciar a API para aplicar as migrações pendentes.

A API usa Express e PostgreSQL. As senhas são armazenadas com hash, as sessões usam JWT e o sistema registra ações de autenticação e administração para auditoria. Os perfis disponíveis são `admin` (administrador), `stock_manager` (responsável pelo almoxarifado) e `requester` (solicitante). A versão local finalizada inclui cadastro de materiais, entradas por lote, estoque e alertas, requisições com aprovação integral ou recusa, administração de usuários e setores, histórico e exportação em PDF. A publicação em VPS e o aceite institucional são etapas distintas da execução local.
