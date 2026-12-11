# Backlog de evolução

Esta lista reúne funções que faltam e partes do sistema que ainda precisam ser testadas. As prioridades são sugestões e devem ser confirmadas pela equipe. Use “Planejado” para itens ainda não implementados e “A validar” quando já há código, mas ainda falta testar.

|ID|Item|Prioridade|Situação|Critério de aceite|
|-|-|-|-|-|
|PB01|Validar login, logout, expiração e revogação de sessão|Alta|A validar|Casos CT01 executados e evidências anexadas|
|PB02|Completar e testar a gestão de usuários e setores|Alta|Parcial|Pessoas com acesso autorizado conseguem fazer as operações definidas; outras não conseguem|
|PB03|Validar cadastro e consulta de materiais|Alta|A validar|Casos CT03 executados com resultados registrados|
|PB04|Testar entradas, lotes, validade e atualização do saldo|Alta|A validar|Os testes CT04 confirmam a atualização correta do estoque e a recusa de dados inválidos|
|PB05|Validar a aprovação integral ou a recusa de requisições|Alta|A validar|A aprovação integral atualiza o estado da requisição; a recusa não altera o estoque|
|PB06|Validar a baixa de estoque por lote durante a aprovação|Alta|A validar|A aprovação baixa as quantidades solicitadas, consome lotes por FEFO e registra as saídas na mesma transação|
|PB07|Reunir o histórico de movimentações e auditoria|Média|Parcial|Usuários autorizados conseguem consultar data, responsável, material e quantidade das operações definidas|
|PB08|Criar relatórios de estoque, requisições e movimentos|Média|Planejado|Relatórios acordados exibem dados corretos e filtros definidos|
|PB09|Validar responsividade e compatibilidade entre navegadores|Média|Planejado|CT07 executado nos tamanhos e navegadores definidos, com evidências|
|PB10|Planejar e realizar uma avaliação de facilidade de uso com a orientação|Média|Planejado|Método combinado, tarefas realizadas e resultados registrados|



