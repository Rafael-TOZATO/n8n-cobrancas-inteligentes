# Auditoria técnica consolidada

## Escopo

Auditoria estática do repositório, workflow n8n, documentação, testes locais e configuração versionada.

## Correções implementadas

- Adição de `id_fatura` como chave única.
- Reserva de envio com estado `processando`.
- Exclusão de registros enviados ou processando.
- Validação de campos obrigatórios.
- Sanitização HTML.
- Retentativas em integrações.
- Ramos de falha para leitura, reserva, Gmail e confirmação.
- Estados `falha_envio` e `processando`.
- Workflow desativado por padrão.
- Testes locais sem dependências externas.
- Script de validação estrutural.
- `.gitignore` para dados locais e logs.
- Documentação de arquitetura, homologação e governança.

## Riscos residuais

| Risco | Criticidade | Estado |
|---|---|---|
| Credenciais reais não fornecidas | Alta | Pendência externa |
| Planilha real não fornecida | Alta | Pendência externa |
| n8n e Gmail não executados em ambiente real | Alta | Não validado |
| Reconciliação após falha entre Gmail e Sheets | Alta | Recuperação operacional necessária |
| LGPD depende de política da organização | Alta | Documentação pendente do responsável |
| Limites da conta Gmail não conhecidos | Média | Configurar por conta real |
| Execução concorrente não tem lock transacional | Média | ID único reduz; reconciliar ambiente |
| Google Sheets não oferece compare-and-set nativo | Alta | Lease cooperativo e reconciliação manual obrigatórios |
| Integrações reais não executadas | Alta | Configurar n8n, Google Sheets e Gmail em homologação |

## Testes executados

Resultados da última execução:

- `npm test`: versão 2.1.0 com 12 testes aprovados, 0 falhas.
- `npm run validate`: workflow válido com 12 nós.
- `git diff --check`: sem problemas de whitespace.

## Evidências verificáveis

- CI versionado em `.github/workflows/ci.yml`.
- Testes nativos do Node.js em `tests/workflow.test.js`.
- Validação estrutural em `scripts/validate-workflow.js`.
- Nenhuma credencial real foi incorporada ao repositório.

## Auditoria da versão 2.2.0

- Suite ampliada: 17 testes aprovados, 0 falhas.
- Validação estrutural: 12 nós, 9 fontes de conexão.
- Lease cooperativo, timestamps e reconciliação incluídos.
- Google Sheets não possui compare-and-set; concorrência absoluta permanece pendente de backend transacional.
- Integrações reais n8n, Google Sheets e Gmail não executadas neste ambiente.

## Pacote comercial

- Arquivo: `n8n-cobrancas-inteligentes-2.2.0.zip`
- SHA-256: `37614e528ae27c45d052ee1bedb81624e63acd39b0203c6f589750d1bd8b0dbc`
- Pacote expandido em ambiente temporário e validado.
- Manifesto confirma ausência de credenciais reais.

## Evidências finais da versão 2.2.0

- Pull Request: `https://github.com/Rafael-TOZATO/n8n-cobrancas-inteligentes/pull/6`
- Merge: `d193211e8e09ab9afaf78203b1c290a94c073927`
- Release: `https://github.com/Rafael-TOZATO/n8n-cobrancas-inteligentes/releases/tag/v2.2.0`
- CI da PR #6: jobs `validate` aprovados.
- Integrações reais: não executadas; evidência externa pendente.

## Evidências de versionamento

- Commit da implementação: `2d0b8973e6a795aa5092f4a6371e907d70846185`
- Pull Request publicada: `https://github.com/Rafael-TOZATO/n8n-cobrancas-inteligentes/pull/2`
- Merge integrado: `cb2af6851bfca75fd67bb170c1243f6594b0fedb`
- CI do merge: job `validate` aprovado em `51849748246` e `51849806208`.
- Commit da versão 2.1.0: `cae417ef86665a1c0f0dcb75f6747df45bf3493c`
- Pull Request da versão 2.1.0: `https://github.com/Rafael-TOZATO/n8n-cobrancas-inteligentes/pull/4`
- Merge da versão 2.1.0: `8eff84bfb74a887d9fba525826c99cd546020d0c`
- CI da versão 2.1.0: jobs `validate` aprovados em `51851292341` e `51851314202`.

## Integrações reais

Não foram executadas chamadas reais ao Google Sheets ou Gmail. Nenhum e-mail ou operação financeira foi produzido.

## Auditoria da versão 2.3.1

- Sincronização HTTP antes da reserva atômica.
- Preservação explícita de `id_fatura`, nome, e-mail e valores entre respostas HTTP.
- Rotas de erro para reconciliação após falhas de reserva, confirmação ou registro de falha.
- README, Dockerfile e CI alinhados ao Node.js 22.5+.

- Testes a partir do repositório: 25 aprovados, 0 reprovados.
- Testes a partir do ZIP extraído: 25 aprovados, 0 reprovados.
- Pacote 2.3.1: SHA-256 `23c84eb3149807f3fe9bc9a48ab74af6a0c9f846406845b5693b1b27a4a0b627`.

## Auditoria da versão 2.3.0

- Backend SQLite transacional implementado.
- API HTTP com claim, sent, failed e reconcile.
- Integração HTTP adicionada ao workflow n8n.
- Testes reais de concorrência executados com SQLite em disco.
- Teste HTTP real da API executado em processo local.
- 24 testes aprovados; 0 reprovados.
- Integrações reais n8n, Google Sheets e Gmail não executadas neste ambiente.

## Pacote comercial 2.3.0

- Inclui workflow, backend, testes, documentação, Docker Compose e script de instalação.
- Foi expandido em diretório temporário e seus arquivos obrigatórios foram verificados.
- Nenhuma credencial real foi incorporada.

## Homologação local executada

- Backend `/health`: HTTP 200.
- API de sincronização: respondida com sucesso em SQLite local.
- Reserva atômica: retornou `claimed`.
- Confirmação: retornou `confirmed`.
- Falha: retornou `failed` e bloqueou nova reserva.
- Lease expirado: reconciliação retornou 1 registro em `falha_envio`.
- Concorrência real SQLite: testada por workers com uma única reserva vencedora.

## Integrações externas pendentes

- n8n: instalação temporária via npm não inicializou no timeout disponível.
- Docker: CLI não disponível neste ambiente.
- Google Sheets: nenhuma credencial OAuth2 autenticada.
- Gmail: nenhuma credencial OAuth2 autenticada.

## Prontidão

- Prontidão técnica local: aprovada
- Prontidão para homologação: preparada
- Prontidão operacional: não aprovada sem homologação externa
- Prontidão comercial: não aprovada sem homologação real
