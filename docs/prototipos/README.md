# Interfaces e protótipos

Entre os arquivos recebidos, não há protótipos de tela nem arquivos de design separados. O próprio sistema já tem telas implementadas, que mostram como a interface está hoje:

| Tela/fluxo | Arquivo | Função |
|---|---|---|
| Login | `src/features/auth/login/Login.tsx` | Autenticação |
| Usuários e setores | `src/components/UsersPage.tsx`, `src/components/DepartmentsPage.tsx` | Administração |
| Materiais e movimentações | `src/features/materials/MaterialsPage.tsx` | Cadastro e movimentações |
| Entrada com lote | `src/features/entries/EntriesPage.tsx` | Registro de entrada e validade |
| Estoque e lotes | `src/features/stock/StockPage.tsx` | Consulta de saldo, lotes e validade |
| Alertas de estoque mínimo | `src/features/stock/LowStockPage.tsx` | Acompanhamento de materiais no mínimo ou abaixo |
| Requisições | `src/features/requisitions/NewRequisitionPage.tsx`, `src/features/requisitions/RequisitionsPage.tsx` | Criação e consulta pelo solicitante |

Os diagramas acadêmicos em `../assets/` mostram as partes e funções do sistema, mas não são desenhos das telas. Quando houver capturas de tela, elas podem ser guardadas aqui junto com a versão do sistema em que foram feitas.
