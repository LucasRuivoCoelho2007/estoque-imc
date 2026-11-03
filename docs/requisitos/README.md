# Requisitos

Os requisitos abaixo consolidam a especificação acadêmica e o comportamento verificável no repositório em 3 de novembro de 2026. “Implementado” indica que há fluxo de interface ou API correspondente no código; não declara validação por testes. “Parcial” indica que existe uma parte do requisito. “Especificado” indica que aparece na documentação recebida, mas não foi localizado no produto atual.

## Funcionais

| ID | Requisito | Prioridade | Situação no código | Evidência/observação |
|---|---|---:|---|---|
| RF01 | Autenticar usuários e encerrar sessão | Alta | Implementado | `server/index.js`; tela de login; sessões JWT em cookie e registro de auditoria |
| RF02 | Administrar usuários e seus perfis | Alta | Parcial | Rotas administrativas e tela de usuários; confirmar cobertura completa de edição e regras com o escopo acadêmico |
| RF03 | Cadastrar e consultar materiais, com unidade, saldo, mínimo e estado ativo | Alta | Implementado | `materials`; tela de materiais e estoque |
| RF04 | Registrar entradas de materiais com quantidade, lote, validade e observação opcional, atualizando o saldo | Alta | Implementado | `POST /api/materials/entries`; transação atualiza lote, material e movimentação |
| RF05 | Criar requisição com materiais e quantidades | Alta | Implementado | `POST /api/requisitions`; solicitante autenticado |
| RF06 | Consultar as próprias requisições e respectivos estados | Alta | Implementado | `GET /api/requisitions/mine` |
| RF07 | Analisar requisições e aprovar, aprovar parcialmente ou recusar | Alta | Especificado | Previsto na documentação acadêmica; fluxo de decisão não localizado na API atual |
| RF08 | Registrar separação/entrega e baixar estoque conforme quantidades aprovadas | Alta | Especificado | Há tabelas de entrega e movimentação, mas o fluxo de entrega não foi localizado |
| RF09 | Consultar materiais ativos com saldo igual ou inferior ao mínimo configurado | Alta | Implementado | `GET /api/materials/low-stock`; tela de alertas atualizada sob demanda |
| RF10 | Consultar histórico detalhado de requisições e movimentações | Média | Parcial | Há consulta de movimentações por material e tabela de auditoria; não foi localizada uma tela consolidada de histórico de todas as operações |
| RF11 | Gerar relatórios de estoque, requisições e movimentações | Média | Especificado | Previsto no documento acadêmico; interface ou endpoint não localizado |
| RF12 | Administrar setores/departamentos | Alta | Implementado | Rotas protegidas para administrador e tela administrativa |
| RF13 | Consultar materiais e lotes, incluindo validade | Média | Implementado | Tela de estoque exibe lotes ordenados por validade e sinaliza lotes vencidos |

## Não funcionais e restrições registradas

| ID | Necessidade | Situação |
|---|---|---|
| RNF01 | Interface responsiva para celular, tablet e computador | Especificado na documentação acadêmica; requer validação visual nas larguras definidas |
| RNF02 | Compatibilidade com navegadores modernos | Especificado; matriz de navegadores e evidências de execução ainda devem ser preenchidas |
| RNF03 | Interface compreensível para os perfis do almoxarifado | Objetivo do projeto; requer avaliação de uso para comprovar |
| RNF04 | Autenticação, autorização por perfil e proteção de credenciais | Parcialmente verificável no código: hash bcrypt, cookie HttpOnly, JWT e guardas de perfil; requisitos de privacidade precisam de avaliação própria |
| RNF05 | Integridade das atualizações de estoque | Implementada para a entrada por lote em transação; fluxos de saída e entrega ainda precisam ser verificados |
| RNF06 | Persistência relacional com PostgreSQL | Implementado, conforme `compose.yaml`, esquema e migrações |

## Regras confirmadas pelo esquema/código

- Os perfis persistidos são `admin`, `stock_manager` e `requester`.
- Quantidades de materiais e lotes não podem ser negativas; quantidades de requisição e movimentação devem ser positivas.
- Os alertas consideram somente materiais ativos com estoque mínimo maior que zero e saldo atual menor ou igual ao mínimo.
- Uma entrada requer material ativo, quantidade inteira positiva, número de lote e validade; o mesmo material, lote e validade são consolidados no mesmo registro de lote.
- Apenas `admin` pode administrar usuários e departamentos; `admin` e `stock_manager` podem executar operações de estoque.
- Os estados permitidos para requisição no esquema são `pending`, `approved`, `rejected`, `fulfilled` e `cancelled`; o fluxo de transição ainda precisa ser implementado e documentado junto às telas de decisão.

## Critérios de aceite iniciais

| ID | Verificação observável | Estado |
|---|---|---|
| CA01 | Credenciais válidas iniciam sessão; inválidas não autenticam; usuário inativo não acessa o sistema | Planejado para validação integrada |
| CA02 | Entrada válida atualiza saldo total, lote e movimentação na mesma operação | Planejado para validação integrada |
| CA03 | Material ativo com saldo menor ou igual ao mínimo aparece na lista de alertas; material acima do mínimo ou inativo não aparece | Planejado para validação funcional |
| CA04 | Solicitante cria uma requisição com itens e consegue consultar apenas as próprias solicitações | Planejado para validação funcional |
| CA05 | Decisão e entrega de requisições atualizam estados e saldo conforme regras aprovadas | Pendente de implementação/validação |

## Histórico

| Versão | Data | Alteração |
|---|---|---|
| 1.0 | 2026-11-03 | Requisitos consolidados a partir da documentação acadêmica recebida e inspeção do código na branch `alerta-estoque-minimo`. |
