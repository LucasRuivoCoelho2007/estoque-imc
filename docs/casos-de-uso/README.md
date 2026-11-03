# Casos de uso

Os atores e objetivos refletem o diagrama recebido e os perfis da aplicação. O material acadêmico descreve o escopo pretendido; os casos marcados como especificados ainda não foram localizados no código.

## Atores

| Ator | Perfil no sistema | Objetivos |
|---|---|---|
| Administrador | `admin` | Administrar usuários e setores; autenticar-se |
| Responsável pelo almoxarifado | `stock_manager` | Consultar estoque e requisições, registrar entrada e movimentação, acompanhar alertas |
| Funcionário solicitante | `requester` | Consultar materiais disponíveis, criar requisições e acompanhar as próprias requisições |

## Diagrama recebido

![Diagrama de casos de uso do Estoque Maria Claro](../assets/diagrama-casos-de-uso.png)

**Fonte:** diagrama fornecido pela equipe, preservado em `assets/diagrama-casos-de-uso.png`. O diagrama representa o escopo acadêmico, inclusive funções ainda não implementadas, como validar requisições, gerenciar entregas e gerar relatórios.

## Fluxos principais

### UC01 — Autenticar usuário

- **Ator:** qualquer perfil cadastrado e ativo.
- **Pré-condição:** usuário existente e ativo.
- **Fluxo:** informa e-mail e senha; o sistema confere a credencial, abre sessão com validade de oito horas e apresenta a área permitida ao perfil.
- **Alternativas:** credenciais ausentes/malformadas retornam erro; credenciais incorretas ou conta inativa não iniciam sessão; excesso de tentativas é limitado.
- **Situação:** implementado em `POST /api/auth/login` e `GET /api/auth/me`.

### UC02 — Administrar usuários e setores

- **Ator:** administrador.
- **Pré-condição:** sessão válida com perfil `admin`.
- **Fluxo:** consulta usuários ou setores e realiza as operações administrativas oferecidas pelas telas e rotas. Alterações em departamentos registram auditoria.
- **Alternativas:** perfil diferente de administrador recebe resposta de acesso negado; nome de setor duplicado é rejeitado.
- **Situação:** implementado para as operações presentes nas telas e API.

### UC03 — Cadastrar material

- **Ator:** usuário com permissão de gestão de estoque.
- **Fluxo:** informa nome, unidade, estoque mínimo e descrição opcional; o sistema valida e grava o material.
- **Situação:** cadastro observado na tela `MaterialsPage`; confirmar a permissão no fluxo de interface antes da publicação da versão.

### UC04 — Registrar entrada por lote

- **Ator:** administrador ou responsável pelo estoque.
- **Pré-condição:** sessão válida e material ativo cadastrado.
- **Fluxo:** seleciona o material, informa quantidade inteira positiva, lote, validade e observação opcional; o sistema atualiza o lote e o saldo e registra a movimentação na mesma transação.
- **Alternativas:** material inexistente/inativo ou dados inválidos impedem o registro; combinação de material, lote e validade existente recebe acréscimo de quantidade.
- **Situação:** implementado em `POST /api/materials/entries`.

### UC05 — Criar e consultar requisição

- **Ator:** solicitante autenticado.
- **Fluxo de criação:** seleciona materiais ativos, informa quantidades e envia; o sistema grava a requisição em estado inicial `pending` e seus itens.
- **Fluxo de consulta:** solicita sua lista; o sistema retorna apenas registros vinculados à conta autenticada.
- **Situação:** implementado nas rotas `/api/requisitions` e `/api/requisitions/mine`.

### UC06 — Consultar alertas de estoque mínimo

- **Ator:** usuário autenticado.
- **Fluxo:** abre a tela de alertas; o sistema lista materiais ativos com estoque mínimo maior que zero cujo saldo está no limite ou abaixo dele. A pessoa pode atualizar a lista manualmente.
- **Situação:** implementado em `GET /api/materials/low-stock` e `LowStockPage`.

### UC07 — Decidir requisição e registrar entrega

- **Ator:** responsável pelo almoxarifado.
- **Fluxo pretendido:** examinar solicitação pendente, aprovar total/parcialmente ou recusar, registrar a entrega e refletir a saída no estoque.
- **Situação:** especificado no documento acadêmico, mas o fluxo de decisão/entrega não foi localizado na implementação analisada.

## Rastreabilidade

Os IDs RF01–RF13 estão definidos em [requisitos](../requisitos/README.md). A especificação acadêmica completa preservada e o diagrama original estão em `assets/`.
