# Validação local do Estoque Maria Claro

## Escopo e ambiente

Registro da validação local da versão atual do projeto. A execução usou uma base PostgreSQL isolada, dados fictícios e contas de teste; não acessou a base configurada para uso real. A API e o front-end foram executados localmente, e o Docker Compose foi usado somente para o PostgreSQL.

- **Período da verificação:** 24–25/11/2026.
- **Ambiente:** Windows; Node.js 24.19.0; npm 11.7.0; PostgreSQL 17 em contêiner local.
- **Instalação:** `npm ci` concluiu sem vulnerabilidades reportadas pelo npm.
- **Migrations:** as dez migrations foram aplicadas na base isolada; uma segunda execução não reaplicou arquivos já registrados.
- **Dados:** usuários, setores, materiais, lotes e requisições fictícios.
- **Limite:** não houve implantação em VPS, acesso à rede da instituição nem aceite de produção.

## Resultados observados

O `package.json` não define um comando `npm test` nem uma ferramenta de cobertura. As 41 verificações de integração registradas abaixo foram executadas por um roteiro local temporário, não incluído no repositório. O relatório documenta esta execução, mas não constitui uma suíte automatizada reproduzível nem comprova a meta de cobertura de 70%.

| Verificação | Resultado local | Limite da evidência |
|---|---|---|
| Build (`npm run build`) | Aprovado; TypeScript e Vite concluíram a compilação. | O build emite aviso de que o bundle principal ultrapassa 500 kB minificados; não impede a execução. |
| Lint (`npm run lint`) | Concluído com código de saída zero. | Permaneceram cinco avisos React em `MaterialsPage`, `StockPage` e `LowStockPage`; não houve erro de lint. |
| Migrações PostgreSQL | Dez migrations aplicadas; nova execução idempotente. | Validado na base local isolada. |
| Integração API e banco | 41 verificações aprovadas, zero falhas e zero achados na execução. | Execução local; os resultados não equivalem a aceite institucional ou teste em produção. |
| Navegação entre páginas | Cinco medições informadas pela equipe: média de 200 ms e pior resultado de 290 ms. | Medição de transição entre páginas; não representa percentil 95 da API sob carga. |
| Resposta da API | Em 50 consultas sequenciais ao painel: P95 de 24,6 ms e máximo de 28,9 ms. | Amostra local do endpoint de painel, sem carga de produção. |
| Chamadas simultâneas | Doze chamadas autenticadas ao painel concluíram com HTTP 200; P95 de 101,3 ms e total de 102,7 ms. | As chamadas compartilharam a mesma sessão. Não constituem teste com 12 usuários distintos nem teste de carga da VPS. |
| Layout responsivo | Painel inicial conferido em 360, 768 e 1.024 px; sem rolagem horizontal ou sobreposição após ajuste. | Verificação limitada ao painel inicial e ao navegador de teste. |
| Relatório PDF | Exportação do histórico gerou um PDF de duas páginas, não vazio e legível. | Verificação local com dados fictícios. |
| Backup e restauração PostgreSQL | Backup lógico da base isolada restaurado em uma base temporária; a cópia manteve as dez migrations e os 25 materiais de teste. A base e o arquivo temporários foram removidos após a conferência. | Comprova restauração local pontual; não testa criptografia, armazenamento externo, monitoramento, retenção ou recuperação em produção. |

## Cenários de integração exercitados

Foram verificadas autenticação e sessão, credencial incorreta, revogação no logout, atributos do cookie, acesso não autenticado, permissões por perfil, cadastro de usuário e setor, rejeição de setor duplicado, cadastro e validação de material, entrada com lote e validade, alertas de estoque mínimo, isolamento das requisições próprias, análise administrativa, aprovação integral, recusa, rejeição de aprovação parcial fora do escopo oficial, prevenção de aprovação repetida, consistência do saldo, consumo de lotes por validade mais próxima (FEFO), movimentação de saída vinculada ao lote, concorrência, rejeição de saldo insuficiente, consulta de histórico, geração de PDF e acesso aos registros de auditoria.

As saídas associadas a lotes atualizam o saldo do lote e registram o vínculo em `stock_movements.lot_id`. A aplicação consome primeiro os lotes com validade mais próxima; em empate, usa a data de criação e o identificador. Saldos legados sem lote podem gerar uma parcela de saída sem `lot_id`, preservando o registro do saldo anterior sem atribuí-lo a um lote incorreto.

## Situação das metas não funcionais

A equipe relata que os requisitos não funcionais definidos no projeto foram atendidos nos testes locais desde a primeira execução. As verificações realizadas nesta validação corroboram o build, o funcionamento dos principais fluxos da API e a ausência de sobreposição no painel inicial nos três tamanhos conferidos. Os números de navegação e as medições da API acima são amostras locais específicas.

Esta execução não produziu relatório de cobertura de testes unitários. Portanto, a meta de 70% de cobertura permanece sem evidência automatizada anexada ao repositório. A disponibilidade de 99% não foi medida durante um período de operação. A projeção de 12 usuários simultâneos não foi validada com 12 usuários distintos, volume de dados representativo ou infraestrutura VPS. A meta de aprendizagem em até 30 minutos requer avaliação com usuários representativos. Essas metas não devem ser descritas como medições de produção.

## Verificações ainda necessárias antes do uso institucional

- Gerar e arquivar relatório de cobertura das regras de negócio críticas, com definição das regras abrangidas.
- Realizar teste de carga com usuários distintos, dados representativos e ambiente de destino; medir P95, CPU, memória e concorrência.
- Monitorar a disponibilidade durante período definido e registrar o método e as interrupções.
- Avaliar a aprendizagem com usuários representativos e registrar participantes, tarefas e resultados.
- Validar firewall, acesso administrativo, segredos separados, cookies `Secure` e `SameSite`, proteção contra CSRF e confiança no proxy na configuração de publicação.
- Configurar cópia externa criptografada, monitorar sua execução e testar a restauração fora do servidor principal.
- Conciliar o estoque do sistema com o estoque físico e registrar o aceite formal da instituição.

## Reprodução da validação básica

Na raiz do repositório, com o PostgreSQL local em estado saudável, execute no CMD:

```cmd
npm ci
npm run db:migrate
npm run lint
npm run build
```

Depois inicie a API e o front-end em terminais separados, conforme o guia principal, e valide uma consulta autenticada ao banco. O endpoint `/api/health` confirma somente que a API responde; não comprova a conexão com o PostgreSQL nem o funcionamento das operações.
