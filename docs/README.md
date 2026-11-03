# Documentação do Estoque Maria Claro

Esta pasta reúne os documentos do sistema de almoxarifado do Instituto Maria Claro. O conteúdo usa os requisitos e diagramas enviados pela equipe e compara essas informações com o código encontrado no repositório em 3 de novembro de 2026. Os documentos indicam o que já funciona no sistema e o que ainda está previsto.

## Navegação

| Pasta | Conteúdo |
|---|---|
| [requisitos](requisitos/README.md) | Requisitos funcionais, não funcionais, regras e situação de implementação |
| [casos-de-uso](casos-de-uso/README.md) | Atores, diagrama e fluxos principais |
| [der](der/README.md) | Diagrama e dicionário das tabelas atuais do banco |
| [arquitetura](arquitetura/README.md) | Componentes e tecnologias da aplicação |
| [prototipos](prototipos/README.md) | Referências às telas implementadas e aos materiais visuais disponíveis |
| [testes](testes/README.md) | Plano de testes e espaço para registrar resultados |
| [decisoes](decisoes/README.md) | Tecnologias usadas e decisões que ainda precisam ser combinadas |
| [continuidade](continuidade/README.md) | Resumo da versão do projeto analisada |
| [backlog](backlog/README.md) | Lista de melhorias e funções que faltam |

## Fontes e referências do projeto

Os diagramas e documentos de referência estão disponíveis em [`assets/`](assets/). Os arquivos acadêmicos descrevem o que o sistema pretende fazer, mas nem todas essas funções estão prontas. O dicionário em Markdown descreve o banco usado pelo código atual; o PDF e a planilha mostram uma versão anterior do modelo de dados.

O modelo acadêmico Fatec ADS está na raiz desta pasta. Ele ajuda a formatar o trabalho acadêmico e complementa os documentos técnicos daqui.

## Situação geral

O projeto tem uma aplicação Web feita com React e TypeScript, uma API em Express e um banco PostgreSQL. O código já permite entrar no sistema, administrar usuários e setores, consultar materiais e registrar entradas com lote e validade, entre outras funções. Aprovar e entregar requisições e gerar relatórios ainda são itens previstos que precisam ser feitos ou conferidos.
