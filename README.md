<p align="center">
  <img src="./Storyboard%20Neon%20de%20Cobran%C3%A7as%20Inteligentes.gif" alt="Storyboard Neon de Cobranças Inteligentes" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/n8n-Workflow-FF6584?style=flat-square&logo=n8n&logoColor=white" alt="n8n">
  <img src="https://img.shields.io/badge/Google%20Sheets-Dados-34A853?style=flat-square&logo=googlesheets&logoColor=white" alt="Google Sheets">
  <img src="https://img.shields.io/badge/Gmail-Notifica%C3%A7%C3%B5es-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Gmail">
  <img src="https://img.shields.io/badge/Security-Hardened-2563EB?style=flat-square" alt="Security">
</p>

# Cobranças Inteligentes

Automação profissional para identificação, preparação e envio controlado de cobranças por e-mail utilizando n8n, Google Sheets e Gmail.

## Estado atual

- Versão da implementação: `2.3.1`
- Workflow: desativado por padrão
- Testes locais: aprovados
- Integrações reais: não validadas neste repositório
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
- Atualização para `falha_envio` após falha de envio
- Retentativas controladas em leitura, reserva, Gmail e confirmação
- Ramos de auditoria para falhas

## Arquitetura

```text
Schedule Trigger
  -> Google Sheets Ler
  -> Validar/Normalizar
  -> Filtrar elegíveis
  -> Backend Reservar (SQLite transacional)
  -> Reservar envio (processando)
  -> Preparar HTML seguro
  -> Gmail
       -> Backend Confirmar ou Registrar Falha
       -> Google Sheets reflar estado
```

Consulte `docs/arquitetura.md` para fluxo detalhado, estados e garantia de recuperação.

## Backend transacional

O projeto inclui uma API SQLite com operações de reserva, confirmação e reconciliação em transações `BEGIN IMMEDIATE`.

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

Docker não estava disponível neste ambiente, mas o pacote inclui um Compose preparado:

```bash
copy .env.example .env
docker compose up --build
```

O Compose inicia o backend em `127.0.0.1:8080` e o n8n em `127.0.0.1:5678`. Importar o workflow `workflow-cobrancas-inteligentes.json` na instância n8n antes da execução.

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

Não instale dependências externas para executar os testes locais. Os testes usam o Node.js nativo.

```bash
git clone https://github.com/Rafael-TOZATO/n8n-cobrancas-inteligentes.git
cd n8n-cobrancas-inteligentes
npm test
npm run validate
```

Versão mínima requerida pelo Node.js `node:sqlite`: `22.5+`.

## Importação no n8n

1. Em uma instância n8n separada de produção, importe `workflow-cobrancas-inteligentes.json`.
2. Configure o ID da planilha nos dois nós Google Sheets.
3. Configure uma credencial Google Sheets OAuth2 válida.
4. Configure uma credencial Gmail OAuth2 válida.
5. Associe a credencial correspondente a todos os nós.
6. Confirme que a aba se chama `Faturas`.
7. Confirme que `id_fatura` é único e nunca reutilizado.
8. Execute a homologação antes de ativar.

O arquivo não contém credenciais reais. Os campos `SUBSTITUIR` são placeholders.

## Segurança e operação

- Não versionar credenciais, tokens, dados reais ou planilhas de produção.
- Não ativar o workflow antes da homologação.
- Revisar destinatários e dados fictícios antes de qualquer execução.
- Limitar acesso à instância n8n e à planilha por necessidade.
- Tratar logs como dados operacionais com dados pessoais.
- Usar ambiente separado para desenvolvimento, homologação e produção.
- Não interpretar status de e-mail como confirmação de pagamento.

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
| Falha do Gmail | Estado `falha_envio` após retentativas |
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
workflow-cobrancas-inteligentes.json
scripts/
  validate-workflow.js
tests/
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
