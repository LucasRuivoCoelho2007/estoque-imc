# Diagrama de casos de uso — sugestão de atualização

> Fonte textual alternativa para revisão do diagrama original `diagrama-casos-de-uso.png`. O arquivo original é uma imagem sem fonte editável; esta proposta distingue funções localizadas no código de funções ainda planejadas. Não é uma aprovação do escopo nem substitui a validação da equipe.

Base da comparação: branch `main`, commit `b8a7b3f8b97d7c132d410a7f31dba41523c47173`; requisitos em `docs/requisitos/README.md`; rotas em `server/index.js`.

```plantuml
@startuml
left to right direction

actor "Funcionário / Solicitante" as Solicitante
actor "Administrador" as Admin
actor "Responsável pelo Almoxarifado" as Responsavel

rectangle "EstoqueMariaClaro" {
  usecase "Autenticar usuário\n(a validar)" as UCAuth
  usecase "Criar requisição\n(a validar)" as UCCriarReq
  usecase "Consultar requisições\n(a validar)" as UCConsultarReq
  usecase "Gerenciar usuários\n(a validar)" as UCGerenciarUsuarios
  usecase "Gerenciar setores\n(a validar)" as UCGerenciarSetores
  usecase "Registrar entrada de materiais\n(a validar)" as UCEntrada
  usecase "Gerenciar estoque\n(a validar)" as UCEstoque
  usecase "Visualizar alertas\n(a validar)" as UCAlertas
  usecase "Consultar histórico\n(a validar)" as UCHistorico
  usecase "Validar requisições\n(planejado)" as UCValidarReq
  usecase "Gerenciar entregas\n(planejado)" as UCEntregas
  usecase "Gerar relatórios\n(planejado)" as UCRelatorios
}

Solicitante -- UCAuth
Solicitante -- UCCriarReq
Solicitante -- UCConsultarReq
Admin -- UCAuth
Admin -- UCGerenciarUsuarios
Admin -- UCGerenciarSetores
Responsavel -- UCAuth
Responsavel -- UCEntrada
Responsavel -- UCEstoque
Responsavel -- UCAlertas
Responsavel -- UCHistorico
Responsavel -- UCValidarReq
Responsavel -- UCEntregas
Responsavel -- UCRelatorios

note bottom of UCAuth
Rotas disponíveis em server/index.js.
Validar fluxo ponta a ponta e permissões.
end note
note bottom of UCValidarReq
Não localizada rota de aprovação/recusa.
end note
note bottom of UCEntregas
Não localizada tabela ou fluxo de entrega
no esquema/migrations deste commit.
end note
note bottom of UCRelatorios
Não localizada geração de relatórios
na API deste commit.
end note
@enduml
```

**Limite:** proposta em PlantUML/Markdown; não foi gerado PNG porque o original não possui fonte diagramável versionada nesta entrega. A equipe pode renderizar após revisar o conteúdo e a ferramenta de modelagem escolhida.
