# Documentação do Estoque Maria Claro

Esta pasta reúne a documentação do sistema de gerenciamento de almoxarifado do Instituto Maria Claro. O material combina requisitos e diagramas do documento de engenharia de software da equipe com a implementação encontrada no repositório em 3 de novembro de 2026. Em cada artefato, as funcionalidades especificadas são distinguidas das já implementadas.

## Navegação

| Pasta | Conteúdo |
|---|---|
| [requisitos](requisitos/README.md) | Requisitos funcionais, não funcionais, regras e situação de implementação |
| [casos-de-uso](casos-de-uso/README.md) | Atores, diagrama e fluxos principais |
| [der](der/README.md) | Modelo relacional e dicionário correspondente ao esquema atual |
| [arquitetura](arquitetura/README.md) | Componentes e tecnologias da aplicação |
| [prototipos](prototipos/README.md) | Referências às telas implementadas e aos materiais visuais disponíveis |
| [testes](testes/README.md) | Plano de verificação sem resultados presumidos |
| [decisoes](decisoes/README.md) | Registros de decisões técnicas observáveis e questões a formalizar |
| [continuidade](continuidade/README.md) | Linha de base do repositório analisado |
| [backlog](backlog/README.md) | Itens de evolução e lacunas entre requisitos e código |

## Materiais recebidos

Os diagramas e documentos originais usados como referência foram preservados em [`assets/`](assets/). Os arquivos acadêmicos são fontes de requisitos e não devem ser lidos como prova de que todas as funcionalidades foram implementadas. O dicionário de dados em Markdown descreve o banco atual; o PDF e a planilha preservados são versões recebidas, com modelo anterior ao esquema vigente.

O template acadêmico Fatec ADS está disponível na raiz desta pasta. Ele orienta a formatação do trabalho acadêmico, mas não substitui esta documentação de engenharia.

## Situação geral

O repositório contém uma aplicação Web com interface React/TypeScript, API Express e PostgreSQL. O código inclui autenticação com perfis, gestão de usuários e setores, materiais, movimentações, entradas com lote e validade, requisições e consulta de estoque mínimo. A aprovação e entrega de requisições, relatórios e outras funções descritas na especificação acadêmica ainda precisam ser verificadas ou implementadas antes de serem apresentadas como concluídas.
