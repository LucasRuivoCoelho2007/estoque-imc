### Executar o projeto

```bash
npm install
npm run dev
```

### Banco PostgreSQL local

O banco de desenvolvimento roda em um container Docker Compose. Assim, o projeto usa PostgreSQL localmente e pode ser levado depois para um servidor ou serviço de nuvem sem trocar o banco. Só muda a configuração de conexão; a instituição poderá decidir a hospedagem mais tarde.

Pré-requisitos: Docker Desktop instalado e em execução.

1. (Opcional) Copie `.env.example` para `.env` e escolha uma senha local. Os valores padrão são exclusivos para desenvolvimento.
2. Inicie o banco na raiz do projeto:

   ```bash
   docker compose up -d db
   docker compose ps
   ```

3. Para abrir o terminal SQL:

   ```bash
   docker compose exec db psql -U estoque_app -d estoque
   ```

   No `psql`, use `\\dt` para listar tabelas e `\\q` para sair.

4. Para parar o container preservando os dados: `docker compose down`.
5. Para apagar também os dados locais e recriar o banco do zero: `docker compose down -v`. **Isso exclui os dados gravados no volume.**

O esquema inicial está em `db/init/001_schema.sql`. O Docker aplica esse arquivo somente na primeira criação do volume `postgres_data`. Para alterações futuras, criaremos migrações numeradas; editar o SQL inicial não altera um banco já inicializado. O serviço publica a porta apenas em `127.0.0.1`, para acesso pela própria máquina.

O primeiro modelo cobre usuários, setores, materiais, requisições e seus itens, entregas e movimentações de estoque, acompanhando o documento de requisitos e as issues mostradas. É uma base para discussão: antes de fechar as regras, precisamos decidir, por exemplo, se a entrega pode ser parcial e como registrar ajustes e devoluções. O frontend não deve conectar diretamente ao banco; novas funcionalidades backend serão acrescentadas pela API.

### Login e gerenciamento de usuários

O backend usa Express e PostgreSQL. Na primeira configuração do banco existente, rode:

```bash
npm install
npm run db:migrate
npm run admin:create
```

O comando de criação solicita nome, e-mail e senha do primeiro administrador; a senha é gravada com hash bcrypt. Antes de iniciar a API, configure `JWT_SECRET` no `.env` (gere um valor aleatório com pelo menos 32 caracteres). No PowerShell, um segredo local pode ser gerado sem exibi-lo na tela:

```powershell
if (-not (Select-String -Path .env -Pattern '^JWT_SECRET=' -Quiet)) {
  Add-Content .env ("JWT_SECRET=" + [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)))
}
```

Inicie a interface com `npm run dev` e a API em outro terminal com `npm run dev:api`. A aplicação usa cookie HttpOnly com JWT de 8 horas, permite encerrar/revogar a sessão, limita tentativas de login e restringe cadastro/edição/desativação de usuários ao perfil administrador. Senhas exigem pelo menos 8 caracteres. As ações de autenticação e administração são registradas em `audit_logs`; esse histórico é consultável em `GET /api/audit` e não possui rota de alteração/exclusão.

Perfis disponíveis: `admin` (administrador), `stock_manager` (responsável pelo almoxarifado) e `requester` (solicitante). Usuários são desativados em vez de excluídos, para preservar referências e auditoria. O sistema impede remover o último administrador ativo. Para a implementação do documento, as rotas de autenticação, o cadastro/gerenciamento de usuários e a auditoria estão cobertas; os demais módulos serão conectados posteriormente.
