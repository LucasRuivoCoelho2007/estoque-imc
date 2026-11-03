# Backlog de evolução

Esta lista reúne funções que faltam e partes do sistema que ainda precisam ser testadas. As prioridades são sugestões e devem ser confirmadas pela equipe. “Implementado” quer dizer que há código para a função, mas não que ela já foi testada.

| ID | Item | Prioridade | Situação | Critério de aceite |
|---|---|---|---|---|
| PB01 | Validar login, logout, expiração e revogação de sessão | Alta | A validar | Casos CT01 executados e evidências anexadas |
| PB02 | Completar e testar a gestão de usuários e setores | Alta | Parcial | Pessoas com acesso autorizado conseguem fazer as operações definidas; outras não conseguem |
| PB03 | Validar cadastro e consulta de materiais | Alta | Implementado, validação pendente | Casos CT03 executados com resultados registrados |
| PB04 | Testar entradas, lotes, validade e atualização do saldo | Alta | Implementado, falta testar | Os testes CT04 confirmam a atualização correta do estoque e a recusa de dados inválidos |
| PB05 | Permitir aprovação total ou parcial e recusa de requisições | Alta | Não encontrado | O sistema salva a decisão, as quantidades aprovadas e o motivo, conforme as regras combinadas |
| PB06 | Registrar entrega e atualizar o saldo do estoque | Alta | Não encontrado | A entrega fica ligada à requisição e o saldo é atualizado corretamente |
| PB07 | Reunir o histórico de movimentações e auditoria | Média | Parcial | Usuários autorizados conseguem consultar data, responsável, material e quantidade das operações definidas |
| PB08 | Criar relatórios de estoque, requisições e movimentos | Média | Não localizado | Relatórios acordados exibem dados corretos e filtros definidos |
| PB09 | Validar responsividade e compatibilidade entre navegadores | Média | Planejado | CT07 executado nos tamanhos e navegadores definidos, com evidências |
| PB10 | Planejar e realizar uma avaliação de facilidade de uso com a orientação | Média | Planejado | Método combinado, tarefas realizadas e resultados registrados |

Use esta lista para acompanhar o que falta. Antes de fazer PB05 e PB06, combine e registre as regras de aprovação e de atualização do estoque em requisitos e decisões.
