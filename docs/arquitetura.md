> **Estado operacional atualizado — 26/12/2026:** a frase histórica ao final deste documento, que informa que Docker/Compose não foram executados naquele ambiente de auditoria, refere-se exclusivamente àquela sessão de validação local. Posteriormente, o responsável confirmou a execução e validação do ambiente Docker, n8n, backend, Google Sheets OAuth2, Gmail OAuth2 e workflow. Consulte [registro-execucao-n8n.md](registro-execucao-n8n.md). A confirmação do operador é mantida distinta da evidência automatizada de código.

---

# Arquitetura

## Componentes

- n8n: agenda e orquestra o workflow.
- Google Sheets: fonte de dados e espelho operacional dos estados.
- Backend Node.js 24+: API HTTP autenticada em produção.
- SQLite: persistência local, transações e eventos de auditoria.
- Gmail: provedor externo para envio de mensagens.
- Docker Compose: configuração isolada do backend e n8n 3.7.6; ainda requer credenciais Google cadastradas no n8n.

## Fluxo implementado

```text
Schedule
  -> Google Sheets: leitura
  -> validação/normalização e filtro de elegibilidade
  -> Backend: sincronizar fatura
  -> preservar contexto original da fatura
  -> Backend: reserva atômica por id_fatura
  -> Google Sheets: estado processando
  -> template HTML seguro
  -> Gmail: tentativa única, sem retry automático
      -> Backend: confirmar enviado ou registrar falha
      -> Google Sheets: atualizar estado
```

O workflow tem 17 nós e 14 fontes de conexão. A validação estrutural não equivale a importação ou execução real no n8n.

O contexto preservado inclui `id_fatura`, `execution_id`, nome, e-mail, forma de pagamento, vencimento, status e valores originais/normalizados. Se o claim HTTP terminar em erro ambíguo ou a atualização inicial da planilha falhar, o fluxo chama o endpoint de falha do backend com o mesmo `execution_id`. Se o claim não tiver sido criado, a API rejeita essa liberação; se o claim tiver sido criado, ele é marcado para reconciliação. Falhas no próprio registro permanecem auditáveis e o lease só poderá ser limpo por reconciliação após expiração.

## Estados e recuperação

| Estado | Significado |
|---|---|
| `pendente` | Elegível para avaliação |
| `processando` | Reserva ativa, com proprietário e expiração |
| `enviado` | Backend confirmou o sucesso retornado pelo Gmail |
| `falha_envio` | Falha ou resultado do envio incerto; exige reconciliação |

A chave de idempotência local é `id_fatura`. Reservas, confirmações e falhas usam `BEGIN IMMEDIATE` no SQLite. O backend bloqueia uma segunda reserva após sucesso ou falha até reconciliação operacional. O lease expira após o período configurado; lease expirado deve ser reconciliado antes de novo processamento.

Google Sheets não oferece compare-and-set transacional e não é o lock autoritativo. Sua atualização pode falhar depois da reserva; nesse caso, o backend mantém o bloqueio e a planilha deve ser reconciliada. A atualização da planilha após o envio também pode falhar, sem que isso autorize novo envio.

## Limite de entrega do Gmail

O Gmail não fornece uma chave de idempotência para este workflow. Um timeout pode ocorrer depois de o Gmail aceitar a mensagem e antes de o n8n receber a resposta. Por isso, a partir da versão 2.3.2, o nó Gmail não repete automaticamente. O ramo de erro registra `falha_envio`; antes de qualquer reprocessamento, um operador deve verificar a pasta Enviados e reconciliar o backend e a planilha. Isso reduz duplicidade, mas não permite garantir entrega exatamente uma vez.

Retentativas permanecem habilitadas em operações de leitura/atualização e chamadas idempotentes ao backend. A semântica exata dos nós precisa ser confirmada na versão n8n usada no ambiente de homologação.

## API e segurança

- `/health` é público para sondagem.
- Em `NODE_ENV=production`, todos os endpoints `/v1/*` exigem `Authorization: Bearer <COLLECTION_API_TOKEN>`.
- O token não deve ser colocado no JSON do workflow ou em logs; o Compose o injeta a partir de `.env`.
- Docker Compose limita as portas publicadas a `127.0.0.1`.
- Credenciais Google permanecem no armazenamento de credenciais do n8n; o workflow versionado usa placeholders.
- Nome é escapado ao compor HTML; o assunto é estático.
- O repositório não contém as credenciais OAuth necessárias para homologação externa.

## Runtime

O backend depende do módulo incorporado `node:sqlite`, portanto requer Node.js 24 ou superior. O `Dockerfile` usa `node:24-alpine`; a imagem n8n está fixada em `3.7.6`. Compose/Docker não foram executados neste ambiente.
