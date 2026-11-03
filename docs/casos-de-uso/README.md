# Casos de uso

Os usuários e suas tarefas foram baseados no diagrama recebido e nos perfis do sistema. Alguns casos estão nos documentos do projeto, mas ainda não aparecem no código.

## Atores

| Ator | Perfil no sistema | Objetivos |
|---|---|---|
| Administrador | `admin` | Administrar usuários e setores; autenticar-se |
| Responsável pelo almoxarifado | `stock_manager` | Consultar estoque e requisições, registrar entrada e movimentação, acompanhar alertas |
| Funcionário solicitante | `requester` | Consultar materiais disponíveis, criar requisições e acompanhar as próprias requisições |

## Diagrama recebido

![Diagrama de casos de uso do Estoque Maria Claro](../assets/diagrama-casos-de-uso.png)

**Fonte:** diagrama enviado pela equipe e guardado em `assets/diagrama-casos-de-uso.png`. Ele mostra o que o projeto pretende oferecer, incluindo funções que ainda faltam, como aprovar requisições, registrar entregas e gerar relatórios.

## Fluxos principais

### UC01 — Autenticar usuário

- **Ator:** qualquer perfil cadastrado e ativo.
- **Pré-condição:** usuário existente e ativo.
- **Fluxo:** informa e-mail e senha; o sistema verifica os dados, inicia uma sessão de oito horas e mostra as funções disponíveis para aquele perfil.
- **Alternativas:** se faltar algum dado ou a conta estiver inativa, o acesso é negado. O sistema também limita tentativas seguidas de login.
- **Situação:** implementado em `POST /api/auth/login` e `GET /api/auth/me`.

### UC02 — Administrar usuários e setores

- **Ator:** administrador.
- **Pré-condição:** sessão válida com perfil `admin`.
- **Fluxo:** consulta usuários ou setores e usa as opções disponíveis nas telas. Alterações em setores ficam registradas no histórico de auditoria.
- **Alternativas:** quem não tem perfil de administrador não pode fazer essas operações; o sistema não aceita dois setores com o mesmo nome.
- **Situação:** implementado para as operações presentes nas telas e API.

### UC03 — Cadastrar material

- **Ator:** administrador ou responsável pelo estoque.
- **Fluxo:** informa nome, unidade, estoque mínimo e descrição opcional; o sistema valida e grava o material.
- **Situação:** a tela `MaterialsPage` permite cadastrar materiais; as permissões devem ser conferidas na interface.

### UC04 — Registrar entrada por lote

- **Ator:** administrador ou responsável pelo estoque.
- **Pré-condição:** sessão válida e material ativo cadastrado.
- **Fluxo:** seleciona o material e informa quantidade, lote, validade e, se quiser, uma observação. O sistema atualiza o lote e o saldo e registra a movimentação juntos.
- **Alternativas:** o sistema recusa materiais inativos ou dados inválidos. Se o material, lote e validade já estiverem cadastrados, soma a quantidade ao lote existente.
- **Situação:** implementado em `POST /api/materials/entries`.

### UC05 — Criar e consultar requisição

- **Ator:** solicitante autenticado.
- **Fluxo de criação:** seleciona materiais ativos, informa as quantidades e envia a requisição. O sistema a salva como `pending` (pendente) junto com os itens.
- **Fluxo de consulta:** abre sua lista de requisições. O sistema mostra apenas as solicitações daquela conta.
- **Situação:** implementado nas rotas `/api/requisitions` e `/api/requisitions/mine`.

### UC06 — Consultar alertas de estoque mínimo

- **Ator:** usuário autenticado.
- **Fluxo:** abre a tela de alertas. O sistema mostra materiais ativos cujo saldo chegou ao mínimo ou está abaixo dele. A lista pode ser atualizada manualmente.
- **Situação:** implementado em `GET /api/materials/low-stock` e `LowStockPage`.

### UC07 — Decidir requisição e registrar entrega

- **Ator:** responsável pelo almoxarifado.
- **Fluxo previsto:** analisar uma solicitação pendente, aprovar tudo ou parte dela, ou recusar. Depois, registrar a entrega e atualizar o estoque.
- **Situação:** descrito no documento acadêmico, mas ainda não encontrado no sistema.

## Rastreabilidade

Os requisitos RF01–RF13 estão listados em [requisitos](../requisitos/README.md). O documento acadêmico e o diagrama original estão em `assets/`.
