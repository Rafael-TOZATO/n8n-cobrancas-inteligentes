# Skill: n8n Cobranças Inteligentes

## Finalidade

Esta skill orienta agentes de IA a analisar, configurar, operar, validar e evoluir o workflow `n8n-cobrancas-inteligentes.json` sem causar cobranças ou comunicações reais sem validação explícita.

## Entradas esperadas

- Instância n8n acessível ao operador
- Credencial Google Sheets OAuth2 válida
- Credencial Gmail OAuth2 válida
- Planilha com aba `Faturas`
- Coluna `id_fatura` única
- Ambiente de homologação separado
- Destinatários de teste controlados

## Saídas esperadas

- Registro elegível reservado com `status_cobranca=processando`
- E-mail testado e enviado somente após validação
- Registro confirmado como `enviado`
- Registro marcado como `falha_envio` após falha definitiva do Gmail
- Evidências de execução sem dados pessoais desnecessários

## Schema mínimo da planilha

```text
id_fatura
nome
email
forma_pagamento
data_vencimento
status_pagamento
valor_fatura
status_cobranca
lease_owner
lease_expires_at
tentativas_envio
last_attempt_at
sent_at
last_error
```

## Estados de cobrança

| Estado | Significado |
|---|---|
| `pendente` | Elegível a avaliação |
| `processando` | Reserva criada antes do envio |
| `enviado` | Workflow recebeu sucesso do Gmail |
| `falha_envio` | Envio falhou ou o resultado é incerto; exige reconciliação operacional |

## Backend transacional

Configure `COBRANCAS_BACKEND_URL` e `COBRANCAS_API_TOKEN` no ambiente n8n.

Endpoints:

- `POST /v1/invoices`: sincronizar fatura
- `POST /v1/claims/{id_fatura}`: reservar atomicamente
- `POST /v1/claims/{id_fatura}/sent`: confirmar envio
- `POST /v1/claims/{id_fatura}/failed`: registrar falha
- `POST /v1/reconcile`: reciclar leases expirados

## Fluxo obrigatório

1. Ler todos os registros da aba `Faturas`.
2. Validar `id_fatura`, e-mail, nome, data, valor e status.
3. Excluir cartão automático, vencimento futuro e registros já enviados/processando.
4. Reservar `processando` pela chave `id_fatura`.
5. Gerar HTML com escapamento.
6. Enviar pelo Gmail sem retentativa automática.
7. Confirmar `enviado` ou registrar `falha_envio`.
8. Tratar cada falha como uma ocorrência auditável.
9. Aplicar reconciliação antes de reciclar leases expirados.

## Regras operacionais

- Nunca usar `email` como chave de atualização.
- Nunca ativar o workflow sem homologação.
- Nunca testar com dados financeiros reais.
- Nunca enviar para destinatários não confirmados.
- Nunca registrar credenciais no JSON ou no repositório.
- Nunca tratar envio como pagamento recebido.
- Nunca reutilizar um `id_fatura`.
- Nunca reexecutar manualmente sem revisar estados `processando`.
- Nunca reprocessar `falha_envio` sem reconciliar a origem da falha.
- Timeout ou erro do Gmail pode ocorrer após aceitação da mensagem; verificar a pasta Enviados antes de liberar/reprocessar.
- Não declarar entrega exatamente uma vez: Gmail não fornece chave de idempotência neste fluxo.

## Comandos do repositório

```bash
npm test
npm run validate
git --no-pager diff --check
git --no-pager status --short --branch
```

Não executar `npm install` ou comandos que alterem dependências sem autorização específica.

## Procedimento de configuração

1. Criar cópia da planilha de produção.
2. Substituir o documento ID nos nós Google Sheets.
3. Selecionar credenciais n8n existentes.
4. Confirmar a coluna `id_fatura`.
5. Confirmar timezone e horário.
6. Executar `npm test` e `npm run validate`.
7. Executar cenário controlado no n8n com dados fictícios.
8. Revisar estados da planilha.
9. Somente então ativar em produção.

## Recuperação

- `processando` sem confirmação: verificar o Gmail e a planilha antes de liberar o registro.
- `falha_envio`: corrigir a causa e reprocessar somente após autorização operacional.
- Falha de leitura: revisar credencial, ID da planilha e execução do n8n.
- Falha de reserva: não prosseguir para o Gmail.
- Falha de confirmação após envio: não reenviar; reconciliar manualmente.

## Segurança

- Minimização e anonimização em testes.
- Logs sem e-mails, nomes ou valores completos.
- Privilégio mínimo em credenciais.
- Separação de ambientes.
- Auditoria de alterações.
- Escapamento obrigatório no HTML.
- Proibição de execução duplicada por ID único.

## QA e aprovação

Uma alteração só pode ser considerada aprovada quando:

1. `npm test` termina com todos os testes aprovados.
2. `npm run validate` termina com sucesso.
3. A planilha homologada contém os campos obrigatórios.
4. Nenhuma configuração real está no repositório.
5. Os cenários críticos foram executados em ambiente controlado.
6. Falhas reais foram verificadas sem uso de destinatários terceiros.
7. Riscos residuais estão documentados.

## Limites

Esta skill não concede acesso a credenciais, não substitui aprovação operacional e não autoriza comunicação comercial sem consentimento aplicável. Integrações reais exigem ambiente, conta e dados validados pelo operador responsável.
