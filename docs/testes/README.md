# Plano de validação

Este documento lista testes para o Estoque Maria Claro. Ainda não há resultados registrados. Execute cada teste em um ambiente descrito abaixo antes de marcá-lo como aprovado.

## Escopo e ambiente

- **Versão de referência:** branch `alerta-estoque-minimo`, conferida em 2026-11-03.
- **Ambiente:** preencher ao executar (sistema operacional, navegador, versões, banco usado e commit).
- **Dados de teste:** use usuários e materiais fictícios. Não inclua senhas reais nem dados pessoais.
- **Estado atual:** não foram anexados resultados de testes automáticos nem de avaliação com usuários.

## Casos de validação planejados

| ID | Requisito | Procedimento | Resultado esperado | Situação/evidência |
|---|---|---|---|---|
| CT01 | RF01 | Entrar com usuário ativo, senha incorreta e usuário inativo; encerrar sessão e consultar `/auth/me` | Só credencial válida mantém sessão; sessão encerrada/inválida não autentica | Planejado; sem execução registrada |
| CT02 | RF02/RF12 | Tentar operações administrativas com `admin` e com perfil sem privilégio; repetir cadastro de setor com nome existente | Permissão é aplicada e duplicidade é recusada | Planejado; sem execução registrada |
| CT03 | RF03 | Cadastrar material com dados válidos, estoque mínimo zero e valor negativo | Dados válidos persistem; valor negativo é rejeitado | Planejado; sem execução registrada |
| CT04 | RF04 | Registrar entrada válida, repetir mesmo lote/validade, testar quantidade inválida e material inativo | Saldo, lote e movimento são consistentes; dados inválidos não alteram o estoque | Planejado; sem execução registrada |
| CT05 | RF09 | Configurar materiais acima, no limite e abaixo do mínimo; incluir material inativo e mínimo zero | Só materiais ativos com mínimo positivo e saldo menor/igual ao mínimo aparecem | Planejado; sem execução registrada |
| CT06 | RF05/RF06 | Criar requisição com um ou mais itens e consultar como solicitante diferente | Requisição é persistida e cada solicitante visualiza apenas as próprias | Planejado; sem execução registrada |
| CT07 | RNF01/RNF02 | Percorrer telas principais em larguras 360, 768 e 1024 px e nos navegadores definidos | Conteúdo e ações principais permanecem acessíveis, sem sobreposições | Planejado; sem execução registrada |
| CT08 | RF07/RF08/RF11 | Exercitar aprovação, recusa, entrega e emissão de relatórios após implementação | Transições e efeitos no saldo seguem regras aprovadas | Bloqueado por funcionalidade não localizada no código |

## Registro de execução

Ao executar cada teste, anote a data, o commit, o ambiente, os dados usados, os passos, o resultado e onde a evidência foi salva. Use os estados `Planejado`, `Aprovado`, `Falhou` ou `Bloqueado`. Marque como aprovado somente depois de observar o resultado.

## Avaliação com usuários

A avaliação de facilidade de uso pode ajudar no trabalho acadêmico. Combine com a orientação o método, quem vai participar, as perguntas e como os dados serão tratados antes de começar. Até lá, mantenha essa avaliação como planejada.
