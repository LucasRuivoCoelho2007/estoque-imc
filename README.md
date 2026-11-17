# Estoque Maria Claro

Sistema web para controle de materiais e requisições do almoxarifado.

## Pré-requisitos

- Node.js instalado
- Docker Desktop instalado e em execução

## Primeira execução

Execute estes passos uma vez na pasta do projeto.

### 1. Configure as variáveis locais

No PowerShell, copie o arquivo de exemplo:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Se o arquivo `.env` já existir, mantenha-o para preservar suas configurações.

Se `JWT_SECRET` ainda estiver com o valor de exemplo, gere um segredo para a sessão da aplicação:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copie o valor exibido e substitua `JWT_SECRET` no arquivo `.env` por esse valor. Esse segredo é local e não deve ser compartilhado.

### 2. Inicie o PostgreSQL

Abra o Docker Desktop e espere ele indicar que está em execução. Então inicie o banco:

```powershell
docker compose up -d db
docker compose ps
```

Na saída, aguarde o serviço `db` ficar `healthy`.

### 3. Instale as dependências e prepare o banco

```powershell
npm install
docker compose up -d db
docker compose ps
npm run db:migrate
```

Aguarde o serviço `db` ficar `healthy` antes de continuar.

### 4. Crie o primeiro administrador localmente

Para desenvolvimento local, use este comando para criar o admin automaticamente sem preencher o formulário:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
$env:ADMIN_NAME = "Admin Local"
$env:ADMIN_EMAIL = "admin@local.test"
$env:ADMIN_PASSWORD = "12345678"
npm run admin:create:auto
```

Se preferir, também é possível criar manualmente:

```powershell
npm run admin:create
```

O comando manual solicita os dados do primeiro administrador. Crie essa conta uma vez; novos usuários são cadastrados depois pela tela **Administração > Usuários**.

Os dois comandos aplicam automaticamente as migrações pendentes antes de criar o administrador. Se uma tentativa anterior mostrou `relation "users" does not exist`, execute novamente o comando após atualizar o projeto; não é necessário apagar o banco ou recriar o volume do Docker.

Se o PowerShell bloquear a execução do `npm` por política de scripts, o comando `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` resolve temporariamente para a sessão atual.

## Iniciar o sistema

Use dois terminais abertos na pasta do projeto. Mantenha ambos em execução enquanto usar o sistema.

No primeiro terminal, inicie a API:

```powershell
npm run dev:api
```

No segundo terminal, inicie o frontend:

```powershell
npm run dev
```

Abra no navegador o endereço local exibido pelo Vite, normalmente `http://localhost:5173`.

## Acessar o banco de dados

Para abrir o terminal SQL do PostgreSQL:

```powershell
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

A API usa Express e PostgreSQL. As senhas são armazenadas com hash, as sessões usam JWT e o sistema registra ações de autenticação e administração para auditoria. Os perfis disponíveis são `admin` (administrador), `stock_manager` (responsável pelo almoxarifado) e `requester` (solicitante). Os demais módulos de estoque e requisições serão implementados por etapas.
