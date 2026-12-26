<p align="center">
  <img src="./Storyboard%20Neon%20de%20Cobran%C3%A7as%20Inteligentes.gif" alt="Storyboard Neon de Cobranças Inteligentes" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/n8n-Workflow-FF6584?style=flat-square&logo=n8n&logoColor=white" alt="n8n">
  <img src="https://img.shields.io/badge/Google%20Sheets-Dados-34A853?style=flat-square&logo=googlesheets&logoColor=white" alt="Google Sheets">
  <img src="https://img.shields.io/badge/Gmail-Notifica%C3%A7%C3%B5es-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Gmail">
  <img src="https://img.shields.io/badge/Security-Reconciliation-2563EB?style=flat-square" alt="Security">
</p>

# Cobranças Inteligentes

Automação profissional para identificação, preparação e envio controlado de cobranças por e-mail utilizando n8n, Google Sheets e Gmail.

## Estado atual

- Versão da implementação: `2.3.2`
- Workflow: desativado por padrão
- Testes locais: aprovados
- Integrações reais n8n/Google Sheets/Gmail: não homologadas
- Uso financeiro real: autorizado somente em ambiente homologado e com destinatários validados

## Funcionalidades

- Execução diária às 08:00 no timezone `America/Sao_Paulo`
- Leitura da aba `Faturas`
- Validação de `id_fatura`, e-mail, nome, data, valor e status
- Exclusão de pagamentos automáticos por cartão
- Exclusão de registros já enviados ou em processamento
- Bloqueio de `falha_envio` até reconciliação operacional
- Reserva por lease com `lease_owner`, `lease_expires_at` e contador de tentativas
- Cálculo seguro de dias em atraso
- Formatação monetária para BRL
- Sanitização HTML
- Reserva de envio antes do Gmail
- Atualização para `enviado` após retorno bem-sucedido
- Reversão da reserva no backend se o claim ou a atualização `processando` da planilha falhar
- Atualização para `falha_envio` após falha de envio
- Retentativas controladas em chamadas idempotentes ao backend e leitura/atualização da planilha
- Sem repetição automática do envio Gmail após falha ou timeout ambíguo
- Preservação de `id_fatura`, `execution_id` e campos originais da fatura após respostas HTTP
- Ramos de auditoria para falhas

## Arquitetura

```text
Schedule Trigger
  -> Google Sheets Ler
  -> Validar/Normalizar
  -> Filtrar elegíveis
  -> Backend Sincronizar -> Preservar contexto -> Reservar (SQLite transacional)
  -> Reservar envio (processando)
  -> Preparar HTML seguro
  -> Gmail
       -> Backend Confirmar ou Registrar Falha
       -> Google Sheets atualizar estado
```

Consulte `docs/arquitetura.md` para fluxo detalhado, estados e garantia de recuperação.

## Backend transacional

O projeto inclui uma API HTTP autenticada em produção e SQLite persistente. Reserva, confirmação, falha e reconciliação usam transações `BEGIN IMMEDIATE`. `/health` é público; os endpoints `/v1/*` exigem token Bearer em produção.

```bash
set COLLECTION_API_TOKEN=troque-por-token-secreto
set COLLECTION_DB=collection.db
npm run backend
```

Variáveis obrigatórias em produção:

- `COLLECTION_API_TOKEN`: token Bearer da API
- `COLLECTION_DB`: caminho do banco SQLite
- `PORT`: porta HTTP, padrão `8080`
- `HOST`: endereço de escuta, padrão `127.0.0.1`

## Docker Compose

O pacote inclui uma configuração Docker Compose. O serviço do backend usa Node.js 24+ para suportar `node:sqlite`:

```bash
copy .env.example .env
# Edite .env e troque o placeholder por um token forte antes de iniciar.
docker compose up --build
```

O Compose fixa o n8n em `3.7.6` e inicia o backend em `127.0.0.1:8080` e o n8n em `127.0.0.1:5678`. Importar o workflow `workflow-cobrancas-inteligentes.json` na instância n8n antes da execução.

## Campos obrigatórios da planilha

| Campo | Tipo esperado | Uso |
|---|---|---|
| `id_fatura` | Texto único | Identificador e chave de atualização |
| `nome` | Texto | Personalização segura da mensagem |
| `email` | Texto | Destinatário validado |
| `forma_pagamento` | Texto | Exclui `cartao_automatico` |
| `data_vencimento` | Data ISO ou aceita pelo n8n | Vencimento e atraso |
| `status_pagamento` | Texto | Deve ser exatamente `inadimplente` |
| `valor_fatura` | Número ou texto monetário | Formatação BRL |
| `status_cobranca` | Texto | Estados `pendente`, `processando`, `enviado`, `falha_envio` |
| `lease_owner` | Texto | Identificador da execução que reservou o registro |
| `lease_expires_at` | ISO 8601 | Expiração da reserva |
| `tentativas_envio` | Número | Contador de tentativas |
| `last_attempt_at` | ISO 8601 | Última tentativa |
| `sent_at` | ISO 8601 | Confirmação do Gmail |
| `last_error` | Texto seguro | Categoria funcional da falha |

## Instalação

O backend requer Node.js 24 ou superior, que fornece `node:sqlite`. Não instale dependências externas para executar os testes locais; eles usam o Node.js nativo.

```bash
git clone https://github.com/Rafael-TOZATO/n8n-cobrancas-inteligentes.git
cd n8n-cobrancas-inteligentes
npm test
npm run validate
```

## Importação no n8n

1. Em uma instância n8n separada de produção, importe `workflow-cobrancas-inteligentes.json`.
2. Configure o ID da planilha nos dois nós Google Sheets.
3. Configure uma credencial Google Sheets OAuth2 válida.
4. Configure uma credencial Gmail OAuth2 válida.
5. Associe a credencial correspondente a todos os nós.
6. Confirme que a aba se chama `Faturas`.
7. Confirme que `id_fatura` é único e nunca reutilizado.
8. Execute a homologação antes de ativar.
9. Mantenha desativadas as retentativas automáticas do nó Gmail.

O arquivo não contém credenciais reais. Os campos `SUBSTITUIR` são placeholders.

## Segurança e operação

- Não versionar credenciais, tokens, dados reais ou planilhas de produção.
- Não ativar o workflow antes da homologação.
- Revisar destinatários e dados fictícios antes de qualquer execução.
- Limitar acesso à instância n8n e à planilha por necessidade.
- Tratar logs como dados operacionais com dados pessoais.
- Usar ambiente separado para desenvolvimento, homologação e produção.
- Não interpretar status de e-mail como confirmação de pagamento.
- Um erro ou timeout do Gmail pode ocorrer após o provedor aceitar a mensagem. Verifique a pasta Enviados antes de qualquer reprocessamento manual.
- O Gmail não oferece chave de idempotência para este fluxo; entrega exatamente uma vez não é garantida.

## Testes locais

```bash
npm test
npm run validate
```

O GitHub Actions executa `npm test`, `npm run validate` e `git diff --check` em cada push e pull request.

Cobertura atual:

- estrutura mínima do workflow
- credenciais substituíveis
- timezone
- fatura elegível
- IDs, e-mails, nomes e valores inválidos
- status já enviado
- falha anterior sem reconciliação
- datas impossíveis
- limites de ID, nome, e-mail e valor
- pagamento automático
- vencimento futuro
- status de pagamento
- escapamento HTML
- chave única em reservas e confirmações
- integridade das conexões
- datas impossíveis
- limites de campos
- lease e reconciliação
- concorrência cooperativa
- concorrência real SQLite
- API HTTP local
- Autenticação Bearer em modo produção e ausência de token nos logs
- Gmail sem repetição automática em resultado ambíguo
- falhas de claim/reserva Google Sheets encaminhadas à reconciliação do backend
- compatibilidade do major Node.js do Dockerfile com `package.json`
- lease e reconciliação de estado
- concorrência de reserva por estado

## Homologação

Usar cópia da planilha, destinatários controlados e dados fictícios.

| Cenário | Resultado esperado |
|---|---|
| ID ausente | Registro excluído |
| E-mail inválido | Registro excluído |
| Pagamento automático | Registro excluído |
| Fatura futura | Registro excluído |
| Status não inadimplente | Registro excluído |
| Registro enviado | Registro excluído |
| Registro elegível | Estado `processando`, HTML seguro, envio único |
| Falha ou timeout do Gmail | Estado `falha_envio`; confirmar a pasta Enviados antes de reprocessar |
| Falha da confirmação | Nó registra falha para recuperação |
| Reexecução | Registro enviado ou processando não é reenviado |

Detalhes em `docs/homologacao.md`.

## Estrutura

```text
README.md
SKILL.md
package.json
.github/
.gitignore
CHANGELOG.md
Dockerfile
docker-compose.yml
.env.example
workflow-cobrancas-inteligentes.json
backend/
  server.js
  collection-store.js
  schema.sql
scripts/
  validate-workflow.js
  create-package.ps1
tests/
  backend.test.js
  workflow.test.js
docs/
  arquitetura.md
  homologacao.md
  governanca.md
  auditoria.md
```

## Pendências externas

- Conexão real n8n/Google/Gmail não validada.
- ID da planilha real não fornecido.
- Credenciais reais não fornecidas.
- Retenção e execução em produção dependem do ambiente do usuário.

## Documentação complementar

- `SKILL.md`: instruções para agentes de IA
- `docs/arquitetura.md`: arquitetura, estados e recuperação
- `docs/homologacao.md`: plano de homologação
- `docs/governanca.md`: LGPD, segurança e operação
- `docs/auditoria.md`: auditoria técnica consolidada
