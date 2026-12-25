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

## Testes executados

Resultados da última execução:

- `npm test`: 8 testes aprovados, 0 falhas.
- `npm run validate`: workflow válido com 12 nós.
- `git diff --check`: sem problemas de whitespace.

## Evidências verificáveis

- CI versionado em `.github/workflows/ci.yml`.
- Testes nativos do Node.js em `tests/workflow.test.js`.
- Validação estrutural em `scripts/validate-workflow.js`.
- Nenhuma credencial real foi incorporada ao repositório.

## Integrações reais

Não foram executadas chamadas reais ao Google Sheets ou Gmail. Nenhum e-mail ou operação financeira foi produzido.

## Prontidão

- Prontidão técnica local: parcial
- Prontidão para homologação: pronta após configuração n8n
- Prontidão operacional: não aprovada
- Prontidão comercial: não aprovada
