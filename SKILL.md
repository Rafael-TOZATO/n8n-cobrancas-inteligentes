---
name: n8n-cobrancas-inteligentes
version: 2.3.3
description: Operar, manter, validar e evoluir o workflow n8n de cobranças inteligentes integrado ao backend SQLite, Google Sheets e Gmail, com idempotência, reconciliação, trilha de auditoria e proteção contra envios duplicados.
---

# Skill: Cobranças Inteligentes com n8n

## Identidade e finalidade

Esta skill orienta agentes da plataforma Agents a analisar, configurar, operar, validar e evoluir o workflow `n8n-cobrancas-inteligentes.json`. O agente deve preservar o estado existente, priorizar continuidade sobre reconstrução e impedir cobranças ou comunicações reais sem os controles operacionais aplicáveis.

Versão do projeto: **2.3.3**.

Estado operacional registrado em 26/12/2026: o responsável operacional confirmou a execução e validação do ambiente Docker, n8n, backend, Google Sheets OAuth2, Gmail OAuth2 e workflow. Consulte `docs/registro-execucao-n8n.md`. Essa informação é uma confirmação do operador, não uma telemetria reproduzível embutida nesta skill.

## Capacidades esperadas do agente

O agente deve:

- Inspecionar os arquivos e a configuração existentes antes de propor mudanças.
- Preservar banco SQLite, volumes Docker, credenciais n8n, workflows, IDs, histórico de execução e evidências.
- Identificar a causa específica de uma falha e corrigir somente o componente afetado.
- Validar o workflow e o backend sem duplicar execuções ou enviar cobranças inadvertidamente.
- Documentar alterações, testes, resultados, riscos residuais e rollback.
- Distinguir evidência observada diretamente, declaração do operador e inferência.
- Nunca afirmar que uma integração foi testada se não houver resultado observável ou confirmação explícita do operador.

## Recursos do projeto

- Workflow: `workflows/cobrancas-inteligentes.json`
- Backend: `backend/server.js` e `backend/collection-store.js`
- Banco: SQLite persistente, com transações `BEGIN IMMEDIATE`
- Orquestração: n8n 3.7.6 no Compose versionado
- Runtime do backend: Node.js 24+
- Planilha: Google Sheets, aba `Faturas`
- E-mail: Gmail OAuth2
- Evidência: `docs/registro-execucao-n8n.md`
- Plano de homologação: `docs/homologacao.md`
- Arquitetura: `docs/arquitetura.md`

## Entradas e pré-requisitos

- Instância n8n acessível ao operador/agente autorizado.
- Credencial Google Sheets OAuth2 válida, armazenada no cofre de credenciais do n8n.
- Credencial Gmail OAuth2 válida, armazenada no cofre de credenciais do n8n.
- Planilha com aba `Faturas` e `id_fatura` único.
- Backend acessível a partir do n8n.
- `COLLECTION_API_TOKEN` disponível como segredo no ambiente, nunca no workflow versionado.
- Ambiente de homologação separado e destinatários internos controlados para testes de envio.

## Saídas esperadas

- Fatura elegível sincronizada e reservada atomicamente.
- Estado da planilha coerente com o backend.
- Mensagem enviada somente quando o cenário e o destinatário estiverem autorizados.
- Estado confirmado como `enviado` após sucesso retornado pelo Gmail.
- Estado `falha_envio` quando houver falha ou resultado ambíguo, com reconciliação antes de qualquer reprocessamento.
- Evidências sem dados pessoais, tokens ou conteúdo financeiro sensível.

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
| `enviado` | Workflow recebeu sucesso do Gmail e confirmou o estado |
| `falha_envio` | Envio falhou ou o resultado é incerto; exige reconciliação operacional |

## Backend transacional

Configure `COBRANCAS_BACKEND_URL` e `COBRANCAS_API_TOKEN` no ambiente n8n, usando armazenamento de segredos. Não inserir o token em JSON versionado, mensagens, logs ou documentação.

Endpoints:

- `POST /v1/invoices`: sincronizar fatura.
- `POST /v1/claims/{id_fatura}`: reservar atomicamente.
- `POST /v1/claims/{id_fatura}/sent`: confirmar envio.
- `POST /v1/claims/{id_fatura}/failed`: registrar falha.
- `POST /v1/reconcile`: reconciliar leases expirados.

Em produção, `/health` é público e os endpoints `/v1/*` exigem Bearer token.

## Fluxo obrigatório

1. Ler os registros da aba `Faturas`.
2. Validar `id_fatura`, e-mail, nome, data, valor e status.
3. Excluir cartão automático, vencimento futuro e registros já enviados/em processamento.
4. Sincronizar a fatura com o backend.
5. Preservar `id_fatura`, `execution_id` e os campos originais da fatura.
6. Reservar atomicamente pela chave `id_fatura`.
7. Atualizar a planilha para `processando`.
8. Gerar HTML com escapamento.
9. Enviar pelo Gmail sem retentativa automática.
10. Confirmar `enviado` ou registrar `falha_envio`.
11. Auditar falhas e reconciliar antes de reciclar leases expirados.

## Regras de segurança e idempotência

- Nunca usar `email` como chave de atualização.
- Nunca reutilizar um `id_fatura`.
- Nunca permitir que uma falha na reserva prossiga para o Gmail.
- Nunca repetir automaticamente o Gmail após erro ou timeout ambíguo.
- Nunca reenviar sem verificar a pasta Enviados e reconciliar backend e planilha.
- Nunca tratar envio como pagamento recebido.
- Nunca ativar workflow de produção durante teste.
- Nunca enviar a destinatários não confirmados.
- Nunca incluir credenciais reais no repositório, prompts, logs ou artefatos.
- Nunca expor nome, e-mail, valor de fatura ou token em logs de diagnóstico.
- Google Sheets não é o lock autoritativo; o backend SQLite controla a reserva.
- Não declarar entrega exatamente uma vez: Gmail não fornece chave de idempotência para este fluxo.

## Procedimento de configuração e validação

1. Confirmar o estado atual do ambiente e preservar a instância existente.
2. Verificar que backend e n8n estão acessíveis, sem recriar containers ou volumes.
3. Confirmar credenciais Google Sheets e Gmail no cofre n8n, sem ler ou exportar segredos.
4. Confirmar IDs de planilha, aba `Faturas`, mapeamento de colunas e destinatários de teste.
5. Executar `npm test` e `npm run validate` no repositório quando houver alteração de código.
6. Executar cenário controlado no n8n com dados fictícios e destinatário interno aprovado.
7. Conferir execução, estado no backend, estado na planilha e resultado de e-mail.
8. Registrar data, versão, cenário, resultado e responsável sem armazenar dados pessoais ou segredos.
9. Manter workflow de produção desativado até a aprovação operacional explícita.

## Comandos do repositório

```bash
npm test
npm run validate
git --no-pager diff --check
git --no-pager status --short --branch
```

Não executar `npm install`, alterar dependências, apagar volumes, recriar bancos ou sobrescrever credenciais sem necessidade técnica comprovada e autorização aplicável.

## Recuperação

- `processando` sem confirmação: verificar Gmail, backend e planilha antes de liberar o registro.
- `falha_envio`: corrigir a causa e reprocessar somente após reconciliação e autorização operacional.
- Falha de leitura: revisar credencial, ID da planilha e execução do n8n.
- Falha de reserva: não prosseguir para o Gmail.
- Falha de confirmação após envio: não reenviar; reconciliar manualmente.
- Falha de conectividade DNS/HTTPS: corrigir a conectividade do ambiente existente; não recriar stack como primeira medida.
- Falha parcial: preservar logs sanitizados e estado persistente, corrigindo apenas o componente afetado.

## QA e aprovação

Uma alteração de código é aprovada quando:

1. `npm test` termina com todos os testes aprovados.
2. `npm run validate` termina com sucesso.
3. Workflow mantém as regras de idempotência e segurança.
4. Nenhuma credencial real está no repositório.
5. Cenários críticos são executados em ambiente controlado.
6. Estados da planilha e backend são coerentes.
7. Riscos residuais e evidências são documentados.

A homologação operacional registrada para a versão 2.3.2 foi confirmada pelo responsável em 26/12/2026. Não reabrir essa homologação nem repetir testes externos já concluídos, salvo quando uma alteração posterior, regressão ou evidência contraditória exigir nova validação.

## Instruções para manutenção na plataforma Agents

- Usar este arquivo raiz `SKILL.md` como fonte principal da skill.
- Manter a versão da skill alinhada ao projeto e atualizar o changelog/documentação quando houver mudança funcional.
- Ao alterar a skill, preservar as seções de idempotência, reconciliação, segurança e validação.
- Não inventar nomes de ferramentas, IDs de credenciais, URLs privadas ou parâmetros não documentados.
- Solicitar/usar conectores somente quando disponíveis e autorizados no ambiente Agents.
- Não considerar a presença da skill como autorização para enviar cobranças ou alterar dados financeiros.

## Limites

Esta skill não concede acesso a credenciais, contas ou instâncias. A confirmação de homologação registrada é uma declaração do responsável operacional. A execução de ações financeiras/comerciais deve respeitar permissões, destinatários, ambiente e controles de mudança aplicáveis.
