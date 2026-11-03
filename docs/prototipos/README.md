# Interfaces e protótipos

Não foi localizado um conjunto separado de protótipos navegáveis ou arquivos de design entre os materiais recebidos. O repositório já contém telas implementadas, que servem como referência atual da interface:

| Tela/fluxo | Arquivo | Função |
|---|---|---|
| Login | `src/features/auth/login/Login.tsx` | Autenticação |
| Usuários e setores | `src/components/UsersPage.tsx`, `src/components/DepartmentsPage.tsx` | Administração |
| Materiais e movimentações | `src/features/materials/MaterialsPage.tsx` | Cadastro e movimentações |
| Entrada com lote | `src/features/entries/EntriesPage.tsx` | Registro de entrada e validade |
| Estoque e lotes | `src/features/stock/StockPage.tsx` | Consulta de saldo, lotes e validade |
| Alertas de estoque mínimo | `src/features/stock/LowStockPage.tsx` | Acompanhamento de materiais no mínimo ou abaixo |
| Requisições | `src/features/requisitions/NewRequisitionPage.tsx`, `src/features/requisitions/RequisitionsPage.tsx` | Criação e consulta pelo solicitante |

Os diagramas acadêmicos preservados em `../assets/` explicam o domínio, mas não representam um protótipo de tela. Capturas de interface podem ser acrescentadas aqui quando forem produzidas para uma versão identificada.
