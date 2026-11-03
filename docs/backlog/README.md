# Backlog de evolução

Este backlog resume o trabalho relacionado a requisitos ainda não concluídos ou cuja validação não está registrada. As prioridades são sugestões de organização com base no fluxo de almoxarifado e devem ser confirmadas pela equipe. `Implementado` não significa testado.

| ID | Item | Prioridade | Situação | Critério de aceite |
|---|---|---|---|---|
| PB01 | Validar login, logout, expiração e revogação de sessão | Alta | A validar | Casos CT01 executados e evidências anexadas |
| PB02 | Completar e validar gestão de usuários e departamentos | Alta | Parcial | Perfis autorizados concluem as operações definidas; tentativa sem permissão é negada |
| PB03 | Validar cadastro e consulta de materiais | Alta | Implementado, validação pendente | Casos CT03 executados com resultados registrados |
| PB04 | Validar entrada, lote, validade e consistência de saldo | Alta | Implementado, validação pendente | Casos CT04 confirmam consistência transacional e rejeição de entradas inválidas |
| PB05 | Implementar decisão de requisição total, parcial ou recusa | Alta | Não localizado | Estado, quantidades aprovadas e justificativa são persistidos conforme regras acordadas |
| PB06 | Implementar registro de entrega e baixa de estoque | Alta | Não localizado | Entrega registrada e saída vinculada à requisição e ao saldo, sem inconsistência |
| PB07 | Consolidar histórico e auditoria acessível aos perfis autorizados | Média | Parcial | Usuário autorizado consulta operações com data, ator, material e quantidade conforme escopo definido |
| PB08 | Criar relatórios de estoque, requisições e movimentos | Média | Não localizado | Relatórios acordados exibem dados corretos e filtros definidos |
| PB09 | Validar responsividade e compatibilidade entre navegadores | Média | Planejado | CT07 executado nos tamanhos e navegadores definidos, com evidências |
| PB10 | Planejar e conduzir avaliação de usabilidade com orientação acadêmica | Média | Planejado | Método aprovado, tarefas realizadas e resultados registrados de forma apropriada |

Use este arquivo como registro de pendências; detalhe regras de aprovação e baixa em requisitos/decisões antes de implementar PB05 e PB06.
