# Arquitetura

## Componentes

- n8n: orquestração e retentativas
- Google Sheets: fonte de dados e máquina de estados
- Gmail: envio da comunicação
- Node.js: validação estática e testes locais

## Fluxo principal

```text
Schedule
  -> Read
  -> Validate
  -> Filter
  -> Reserve
  -> Render
  -> Gmail
  -> Confirm or mark failure
```

## Máquina de estados

| Estado | Próximo estado permitido |
|---|---|
| `pendente` | `processando` |
| `processando` | `enviado` ou `falha_envio` |
| `falha_envio` | reprocessamento somente após decisão operacional |
| `enviado` | terminal |

## Idempotência

A chave técnica é `id_fatura`. Antes do Gmail, o workflow tenta atualizar o registro para `processando`. Execuções futuras excluem `processando` e `enviado`, reduzindo duplicidade.

Uma falha do Gmail é registrada como `falha_envio`. Falha parcial entre Gmail e confirmação exige reconciliação manual; o workflow não reenvia automaticamente nesse estado.

## Concorrência e leases

Cada reserva usa `lease_owner`, `lease_expires_at` e `tentativas_envio`. O lease possui validade inicial de uma hora e impede que execuções futuras tratem o registro como elegível.

Google Sheets não oferece compare-and-set transacional. Portanto, a proteção é cooperativa e exige reconciliação: registros em `processando` com lease expirado devem ser reconciliados antes da nova reserva. Não há garantia de atomicidade entre duas atualizações simultâneas sem um banco ou API com transação.

## Backend transacional implementado

O backend SQLite usa `BEGIN IMMEDIATE`, chave primária `id_fatura`, índices de estado/lease e tabela de eventos. Claims, confirmações e falhas são serializados no banco. O n8n chama o backend por HTTP antes e depois do Gmail.

## Retentativas

| Integração | Retentativas | Intervalo |
|---|---:|---:|
| Google Sheets leitura | 3 | 3 segundos |
| Google Sheets reserva | 3 | 3 segundos |
| Gmail | 4 | 5 segundos |
| Google Sheets confirmação | 4 | 3 segundos |

Retentativas são configurações do nó; confirmação real depende da versão/instância n8n.

## Segurança

- Credenciais permanecem no cofre n8n.
- JSON versionado contém apenas placeholders.
- Nome e conteúdo são escapados em HTML.
- Assunto não incorpora dados pessoais.
- Logs não incluem valor, nome ou e-mail no código da implementação.
