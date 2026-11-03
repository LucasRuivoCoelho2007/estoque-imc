# Requisitos

Esta lista reúne os requisitos do trabalho acadêmico e o que foi encontrado no código em 3 de novembro de 2026. “Implementado” quer dizer que existe uma tela ou uma função correspondente no código; não significa que passou por testes. “Parcial” quer dizer que só uma parte está pronta. “Especificado” quer dizer que está nos documentos do projeto, mas ainda não foi encontrado no sistema.

## Funcionais

| ID | Requisito | Prioridade | Situação no código | Evidência/observação |
|---|---|---:|---|---|
| RF01 | Autenticar usuários e encerrar sessão | Alta | Implementado | `server/index.js`; tela de login; sessões JWT em cookie e registro de auditoria |
| RF02 | Administrar usuários e seus perfis | Alta | Parcial | Há funções administrativas e uma tela de usuários; falta conferir se todas as ações previstas estão cobertas |
| RF03 | Cadastrar e consultar materiais, com unidade, saldo, mínimo e estado ativo | Alta | Implementado | `materials`; tela de materiais e estoque |
| RF04 | Registrar entradas de materiais com quantidade, lote, validade e observação opcional, atualizando o saldo | Alta | Implementado | `POST /api/materials/entries` atualiza o lote, o saldo e o histórico juntos |
| RF05 | Criar requisição com materiais e quantidades | Alta | Implementado | `POST /api/requisitions`; solicitante autenticado |
| RF06 | Consultar as próprias requisições e respectivos estados | Alta | Implementado | `GET /api/requisitions/mine` |
| RF07 | Analisar requisições e aprovar, aprovar parcialmente ou recusar | Alta | Especificado | Está nos documentos acadêmicos, mas a função não foi encontrada na API atual |
| RF08 | Registrar separação/entrega e baixar estoque conforme quantidades aprovadas | Alta | Especificado | O banco tem tabelas de entrega e movimentação, mas não foi encontrado um fluxo de entrega no sistema |
| RF09 | Consultar materiais ativos com saldo igual ou inferior ao mínimo configurado | Alta | Implementado | `GET /api/materials/low-stock`; tela de alertas atualizada sob demanda |
| RF10 | Consultar histórico detalhado de requisições e movimentações | Média | Parcial | É possível consultar movimentações por material e há registros de auditoria; falta uma tela com o histórico completo |
| RF11 | Gerar relatórios de estoque, requisições e movimentações | Média | Especificado | Está previsto no documento acadêmico, mas a tela e a função não foram encontradas |
| RF12 | Administrar setores/departamentos | Alta | Implementado | Rotas protegidas para administrador e tela administrativa |
| RF13 | Consultar materiais e lotes, incluindo validade | Média | Implementado | A tela de estoque mostra os lotes por data de validade e indica quando um lote venceu |

## Não funcionais e restrições registradas

| ID | Necessidade | Situação |
|---|---|---|
| RNF01 | Interface que se adapte a celulares, tablets e computadores | Está nos documentos acadêmicos; falta conferir visualmente nos tamanhos definidos |
| RNF02 | Compatibilidade com navegadores modernos | Está especificado; falta registrar os navegadores e os resultados dos testes |
| RNF03 | Interface fácil de entender para os perfis do almoxarifado | É um objetivo do projeto; precisa ser avaliado com usuários |
| RNF04 | Login, acesso conforme o perfil e proteção de senhas | O código usa bcrypt, cookie HttpOnly, JWT e checagem de perfil; os outros cuidados com dados precisam de avaliação |
| RNF05 | Manter corretos os saldos do estoque | A entrada por lote atualiza os dados em conjunto; falta conferir os fluxos de saída e entrega |
| RNF06 | Persistência relacional com PostgreSQL | Implementado, conforme `compose.yaml`, esquema e migrações |

## Regras encontradas no código e no banco

- Os perfis persistidos são `admin`, `stock_manager` e `requester`.
- O saldo de materiais e lotes não pode ser negativo. A quantidade em uma requisição ou movimentação deve ser maior que zero.
- Os alertas consideram somente materiais ativos com estoque mínimo maior que zero e saldo atual menor ou igual ao mínimo.
- Para registrar uma entrada, o material precisa estar ativo. A quantidade deve ser um número inteiro positivo e é preciso informar lote e validade. Entradas com o mesmo material, lote e validade são somadas ao mesmo lote.
- Apenas `admin` pode administrar usuários e departamentos; `admin` e `stock_manager` podem executar operações de estoque.
- O banco aceita estes estados de requisição: `pending`, `approved`, `rejected`, `fulfilled` e `cancelled`. As regras para passar de um estado a outro ainda precisam ser definidas e implementadas.

## Critérios de aceite iniciais

| ID | Verificação observável | Estado |
|---|---|---|
| CA01 | Credenciais válidas iniciam sessão; inválidas não autenticam; usuário inativo não acessa o sistema | Planejado para validação integrada |
| CA02 | Uma entrada válida atualiza o saldo, o lote e o histórico juntos | Planejado para teste integrado |
| CA03 | Material ativo com saldo menor ou igual ao mínimo aparece na lista de alertas; material acima do mínimo ou inativo não aparece | Planejado para validação funcional |
| CA04 | Solicitante cria uma requisição com itens e consegue consultar apenas as próprias solicitações | Planejado para validação funcional |
| CA05 | Decisão e entrega de requisições atualizam estados e saldo conforme regras aprovadas | Pendente de implementação/validação |

## Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1.0 | 2026-11-03 | Requisitos reunidos a partir dos documentos acadêmicos e do código na branch `alerta-estoque-minimo`. |
