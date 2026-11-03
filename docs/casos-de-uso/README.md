# Casos de uso

Os usuários e suas tarefas seguem o diagrama de casos de uso e os perfis do sistema. Alguns casos estão previstos nos documentos do projeto, mas ainda não aparecem no código.

## Atores

| Ator | Perfil no sistema | Objetivos |
|---|---|---|
| Administrador | `admin` | Administrar usuários e setores; autenticar-se |
| Responsável pelo almoxarifado | `stock_manager` | Consultar estoque e requisições, registrar entrada e movimentação, acompanhar alertas |
| Funcionário solicitante | `requester` | Consultar materiais disponíveis, criar requisições e acompanhar as próprias requisições |

## Diagrama de casos de uso

![Diagrama de casos de uso do Estoque Maria Claro](../assets/diagrama-casos-de-uso.png)

**Fonte:** diagrama de casos de uso do projeto (`assets/diagrama-casos-de-uso.png`). Ele mostra as funções previstas, incluindo aprovar requisições, registrar entregas e gerar relatórios.

## Fluxos principais

### UC01 — Autenticar usuário

- **Requisitos relacionados:** RF01.

- **Ator:** qualquer perfil cadastrado e ativo.
- **Pré-condição:** usuário existente e ativo.
- **Fluxo:** informa e-mail e senha; o sistema verifica os dados, inicia uma sessão de oito horas e mostra as funções disponíveis para aquele perfil.
- **Alternativas:** se faltar algum dado ou a conta estiver inativa, o acesso é negado. O sistema também limita tentativas seguidas de login.
- **Situação:** a validar; código em `POST /api/auth/login` e `GET /api/auth/me`.

### UC02 — Administrar usuários e setores

- **Requisitos relacionados:** RF02 e RF12.

- **Ator:** administrador.
- **Pré-condição:** sessão válida com perfil `admin`.
- **Fluxo:** consulta usuários ou setores e usa as opções disponíveis nas telas. Alterações em setores ficam registradas no histórico de auditoria.
- **Alternativas:** quem não tem perfil de administrador não pode fazer essas operações; o sistema não aceita dois setores com o mesmo nome.
- **Situação:** parcial; as operações presentes nas telas e na API precisam ser conferidas com todo o escopo previsto.

### UC03 — Cadastrar e consultar materiais e lotes

- **Requisitos relacionados:** RF03 e RF13.

- **Ator:** administrador ou responsável pelo estoque.
- **Fluxo de cadastro:** informa nome, unidade, estoque mínimo e descrição opcional; o sistema valida e grava o material.
- **Fluxo de consulta:** abre a tela de estoque, pesquisa pelo nome e confere saldo, mínimo e situação. Para ver os lotes, seleciona o material; o sistema mostra quantidades e validades.
- **Situação:** a validar; cadastro e consulta estão disponíveis nas telas de materiais e estoque.

### UC04 — Registrar entrada por lote

- **Requisito relacionado:** RF04.

- **Ator:** administrador ou responsável pelo estoque.
- **Pré-condição:** sessão válida e material ativo cadastrado.
- **Fluxo:** seleciona o material e informa quantidade, lote, validade e, se quiser, uma observação. O sistema atualiza o lote e o saldo e registra a movimentação juntos.
- **Alternativas:** o sistema recusa materiais inativos ou dados inválidos. Se o material, lote e validade já estiverem cadastrados, soma a quantidade ao lote existente.
- **Situação:** a validar; código em `POST /api/materials/entries`.

### UC05 — Criar e consultar requisição

- **Requisitos relacionados:** RF05 e RF06.

- **Ator:** solicitante autenticado.
- **Fluxo de criação:** seleciona materiais ativos, informa as quantidades e envia a requisição. O sistema a salva como `pending` (pendente) junto com os itens.
- **Fluxo de consulta:** abre sua lista de requisições. O sistema mostra apenas as solicitações daquela conta.
- **Situação:** a validar; código nas rotas `/api/requisitions` e `/api/requisitions/mine`.

### UC06 — Consultar alertas de estoque mínimo

- **Requisito relacionado:** RF09.

- **Ator:** usuário autenticado.
- **Fluxo:** abre a tela de alertas. O sistema mostra materiais ativos cujo saldo chegou ao mínimo ou está abaixo dele. A lista pode ser atualizada manualmente.
- **Situação:** a validar; código em `GET /api/materials/low-stock` e `LowStockPage`.

### UC07 — Decidir requisição e registrar entrega

- **Requisitos relacionados:** RF07 e RF08.

- **Ator:** responsável pelo almoxarifado.
- **Fluxo previsto:** analisar uma solicitação pendente, aprovar tudo ou parte dela, ou recusar. Depois, registrar a entrega e atualizar o estoque.
- **Situação:** planejado; descrito no documento acadêmico, mas ainda não encontrado no sistema.

### UC08 — Consultar histórico de movimentações

- **Requisito relacionado:** RF10.
- **Ator:** responsável pelo almoxarifado; administrador para consultar registros de auditoria.
- **Fluxo:** seleciona um material e consulta suas movimentações. Para os registros de auditoria, o administrador abre a consulta administrativa.
- **Situação:** parcial; ainda não há uma tela única com todo o histórico de requisições e movimentações.

### UC09 — Gerar relatórios

- **Requisito relacionado:** RF11.
- **Ator:** responsável pelo almoxarifado ou administrador.
- **Fluxo previsto:** escolhe o tipo de relatório e os filtros; o sistema reúne e apresenta os dados de estoque, requisições ou movimentações.
- **Situação:** planejado; a tela e a função ainda não foram encontradas no sistema.

## Rastreabilidade

Os requisitos RF01–RF13 estão listados em [requisitos](../requisitos/README.md), com o ID do caso de uso relacionado. O documento acadêmico e o diagrama original estão em `assets/`.
