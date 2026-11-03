# Plano de validação

Este documento define verificações para o Estoque Maria Claro. Nenhum resultado de teste é declarado nesta versão; os cenários abaixo estão planejados e precisam ser executados em ambiente identificado antes de serem marcados como aprovados.

## Escopo e ambiente

- **Versão de referência:** branch `alerta-estoque-minimo`, snapshot analisado em 2026-11-03.
- **Ambiente:** a preencher na execução (sistema operacional, navegador, versões, configuração de banco e commit).
- **Dados de teste:** usar usuários e materiais sintéticos; não registrar credenciais reais ou dados pessoais.
- **Limitação atual:** não há evidências anexadas de execução automatizada ou avaliação com usuários.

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

Ao executar cada caso, registre data, commit, ambiente, dados sintéticos, passos, resultado observado, situação e caminho da evidência. Use estados `Planejado`, `Aprovado`, `Falhou` ou `Bloqueado`. Não altere o estado para `Aprovado` sem resultado observado.

## Avaliação com usuários

A avaliação de usabilidade é pertinente ao objetivo acadêmico. O método, participantes, instrumento e cuidados de dados precisam ser definidos com a orientação antes de qualquer coleta. Até haver execução, a avaliação deve permanecer identificada como planejada.
