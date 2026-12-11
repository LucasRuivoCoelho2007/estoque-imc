# Requisitos

Esta lista reúne os requisitos do trabalho acadêmico e o que foi encontrado no código em 11 de dezembro de 2026. “A validar” indica que há código para a função, mas a validação funcional ainda está pendente. “Parcial” indica que só uma parte está pronta. “Planejado” indica que a função está prevista nos documentos, mas ainda não foi encontrada no sistema.

## Funcionais

| ID | Requisito | Caso de uso | Prioridade | Situação no código | Evidência/observação |
|---|---|---|---:|---|---|
| RF01 | Autenticar usuários e encerrar sessão | UC01 | Alta | A validar | `server/index.js`; tela de login; sessões JWT em cookie e registro de auditoria |
| RF02 | Administrar usuários e seus perfis | UC02 | Alta | Parcial | Há funções administrativas e uma tela de usuários; falta conferir se todas as ações previstas estão cobertas |
| RF03 | Cadastrar e consultar materiais, com unidade, saldo, mínimo e estado ativo | UC03 | Alta | A validar | `materials`; telas de materiais e estoque |
| RF04 | Registrar entradas de materiais com quantidade, lote, validade e observação opcional, atualizando o saldo | UC04 | Alta | A validar | `POST /api/materials/entries` atualiza o lote, o saldo e o histórico juntos |
| RF05 | Criar requisição com materiais e quantidades | UC05 | Alta | A validar | `POST /api/requisitions`; solicitante autenticado |
| RF06 | Consultar as próprias requisições e respectivos estados | UC05 | Alta | A validar | `GET /api/requisitions/mine` |
| RF07 | Analisar requisições e aprovar integralmente ou recusar | UC07 | Alta | A validar | `POST /api/requisitions/:id/review` aceita requisições pendentes; a aprovação verifica todos os itens e a recusa não altera o estoque |
| RF08 | Baixar o estoque e registrar as saídas por lote quando a requisição é aprovada | UC07 | Alta | A validar | A aprovação atualiza o saldo, consome lotes por FEFO e registra movimentações na mesma transação |
| RF09 | Consultar materiais ativos com saldo igual ou inferior ao mínimo configurado | UC06 | Alta | A validar | `GET /api/materials/low-stock`; tela de alertas atualizada sob demanda |
| RF10 | Consultar histórico detalhado de requisições e movimentações | UC08 | Parcial | É possível consultar movimentações por material e há registros de auditoria; falta uma tela com o histórico completo |
| RF11 | Gerar relatórios de estoque, requisições e movimentações | UC09 | Planejado | Está previsto no documento acadêmico, mas a tela e a função não foram encontradas |
| RF12 | Administrar setores/departamentos | UC02 | Alta | A validar | Rotas protegidas para administrador e tela administrativa |
| RF13 | Consultar materiais e lotes, incluindo validade | UC03 | Média | A validar | A tela de estoque mostra os lotes por data de validade e indica quando um lote venceu |

## Não funcionais e restrições registradas

| ID | Necessidade | Situação |
|---|---|---|
| RNF01 | Interface que se adapte a celulares, tablets e computadores | Está nos documentos acadêmicos; falta conferir visualmente nos tamanhos definidos |
| RNF02 | Compatibilidade com navegadores modernos | Está especificado; falta registrar os navegadores e os resultados dos testes |
| RNF03 | Interface fácil de entender para os perfis do almoxarifado | É um objetivo do projeto; precisa ser avaliado com usuários |
| RNF04 | Login, acesso conforme o perfil e proteção de senhas | O código usa bcrypt, cookie HttpOnly, JWT e checagem de perfil; os outros cuidados com dados precisam de avaliação |
| RNF05 | Manter corretos os saldos do estoque | A aprovação atualiza saldo, lotes e movimentações na mesma transação; validação funcional pendente |
| RNF06 | Persistência relacional com PostgreSQL | A validar, conforme `compose.yaml`, esquema e migrações |

## Regras encontradas no código e no banco

- Os perfis persistidos são `admin`, `stock_manager` e `requester`.
- O saldo de materiais e lotes não pode ser negativo. A quantidade em uma requisição ou movimentação deve ser maior que zero.
- Os alertas consideram somente materiais ativos com estoque mínimo maior que zero e saldo atual menor ou igual ao mínimo.
- Para registrar uma entrada, o material precisa estar ativo. A quantidade deve ser um número inteiro positivo e é preciso informar lote e validade. Entradas com o mesmo material, lote e validade são somadas ao mesmo lote.
- Apenas `admin` pode administrar usuários e departamentos; `admin` e `stock_manager` podem executar operações de estoque.
- O banco aceita estes estados de requisição: `pending`, `approved`, `rejected`, `fulfilled` e `cancelled`. A rota de análise implementa a transição de `pending` para `approved` ou `rejected`; não foi encontrado na API um fluxo para `fulfilled` ou `cancelled`.

## Relação entre requisitos e casos de uso

Todos os requisitos funcionais RF01–RF13 estão ligados a pelo menos um caso de uso. Os casos de uso e seus fluxos estão descritos em [Casos de uso](../casos-de-uso/README.md). Quando o requisito ainda está planejado ou parcialmente implementado, essa situação também aparece na tabela acima.

## Critérios de aceite iniciais

| ID | Verificação observável | Estado |
|---|---|---|
| CA01 | Credenciais válidas iniciam sessão; inválidas não autenticam; usuário inativo não acessa o sistema | Planejado para validação integrada |
| CA02 | Uma entrada válida atualiza o saldo, o lote e o histórico juntos | Planejado para teste integrado |
| CA03 | Material ativo com saldo menor ou igual ao mínimo aparece na lista de alertas; material acima do mínimo ou inativo não aparece | Planejado para validação funcional |
| CA04 | Solicitante cria uma requisição com itens e consegue consultar apenas as próprias solicitações | Planejado para validação funcional |
| CA05 | Aprovação integral atualiza o estado, baixa o estoque e registra as saídas por lote na mesma transação; recusa atualiza o estado sem alterar o estoque | Implementado no código; validação integrada pendente |

## Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1.0 | 2026-11-03 | Requisitos reunidos a partir dos documentos acadêmicos e do código na branch `alerta-estoque-minimo`. |
| 1.1 | 2026-12-11 | Requisitos de análise e baixa de requisições atualizados para o fluxo de aprovação integral ou recusa. |
