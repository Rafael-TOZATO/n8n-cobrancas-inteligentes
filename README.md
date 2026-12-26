<p align="center">
  <img src="./Storyboard%20Neon%20de%20Cobran%C3%A7as%20Inteligentes.gif" alt="Storyboard Neon de Cobranças Inteligentes" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/n8n-Workflow-FF6584?style=flat-square&logo=n8n&logoColor=white" alt="n8n">
  <img src="https://img.shields.io/badge/Google%20Sheets-Dados-34A853?style=flat-square&logo=googlesheets&logoColor=white" alt="Google Sheets">
  <img src="https://img.shields.io/badge/Gmail-Notifica%C3%A7%C3%B5es-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Gmail">
  <img src="https://img.shields.io/badge/Security-Reconciliation-2563EB?style=flat-square" alt="Security">
</p>

Automação profissional para identificação, preparação e envio controlado de cobranças por e-mail utilizando n8n, Google Sheets e Gmail.

## Estado atual

- Versão da implementação: `2.3.2`
- Código da versão 2.3.2 integrado à branch `main` pelo PR #11.
- Ambiente Docker e serviço n8n: execução confirmada pelo responsável operacional.
- Backend transacional: execução confirmada pelo responsável operacional.
- Google Sheets OAuth2 e Gmail OAuth2: configuração e validação confirmadas pelo responsável operacional.
- Workflow n8n: importação, configuração, execução e validação confirmadas pelo responsável operacional.
- Registro formal da confirmação: [docs/registro-execucao-n8n.md](docs/registro-execucao-n8n.md).
- O workflow permanece desativado no artefato versionado; a ativação operacional deve seguir o controle de mudança do ambiente.
- Testes automatizados de código: 29 aprovados na validação registrada para a versão 2.3.2.

**Critério de evidência:** a homologação externa descrita neste repositório foi confirmada expressamente pelo responsável operacional em 26/12/2026. A confirmação é registrada como declaração do operador; este repositório não armazena tokens, credenciais, dados pessoais, conteúdo de planilhas nem comprovantes de e-mail.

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

O Compose fixa o n8n em `3.7.6` e inicia o backend em `127.0.0.1:8080` e o n8n em `127.0.0.1:5678`. O ambiente operacional foi confirmado pelo responsável; o Compose é mantido como configuração reproduzível do projeto.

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

## Instalação e testes locais

O backend requer Node.js 24 ou superior, que fornece `node:sqlite`.

```bash
git clone https://github.com/Rafael-TOZATO/n8n-cobrancas-inteligentes.git
cd n8n-cobrancas-inteligentes
npm test
npm run validate
```

## Importação e configuração no n8n

1. Importe `workflow-cobrancas-inteligentes.json` na instância n8n.
2. Configure o ID da planilha nos dois nós Google Sheets.
3. Selecione uma credencial Google Sheets OAuth2 válida.
4. Selecione uma credencial Gmail OAuth2 válida.
5. Associe a credencial correspondente a todos os nós.
6. Confirme que a aba se chama `Faturas`.
7. Confirme que `id_fatura` é único e nunca reutilizado.
8. Execute e valide em ambiente controlado antes de ativar.
9. Mantenha desativadas as retentativas automáticas do nó Gmail.

O arquivo versionado não contém credenciais reais. Os campos `SUBSTITUIR` são placeholders.

## Segurança e operação

- Não versionar credenciais, tokens, dados reais ou planilhas de produção.
- Não ativar o workflow sem aprovação operacional.
- Revisar destinatários e dados fictícios antes de qualquer execução de teste.
- Limitar acesso à instância n8n e à planilha por necessidade.
- Tratar logs como dados operacionais com dados pessoais.
- Usar ambiente separado para desenvolvimento, homologação e produção.
- Não interpretar status de e-mail como confirmação de pagamento.
- Um erro ou timeout do Gmail pode ocorrer após o provedor aceitar a mensagem. Verifique a pasta Enviados antes de qualquer reprocessamento manual.
- O Gmail não oferece chave de idempotência para este fluxo; entrega exatamente uma vez não é garantida.

## Testes automatizados

```bash
npm test
npm run validate
```

O GitHub Actions executa `npm test`, `npm run validate` e `git diff --check` em cada push e pull request. A evidência da execução local da versão 2.3.2 registra 29 testes aprovados e validação estrutural de 17 nós e 14 fontes de conexão.

## Skill para a plataforma Agents

A skill operacional está no arquivo raiz [SKILL.md](SKILL.md). Ela descreve finalidade, pré-requisitos, ferramentas, fluxo de execução, regras de segurança, recuperação, validação e limites de autonomia. O arquivo pode ser usado como base de atualização/publicação na plataforma Agents.

## Histórico de homologação

- Integração de código 2.3.2: PR #11 integrado à branch `main`.
- Execução e validação do ambiente n8n, backend, Docker, Google Sheets e Gmail: confirmadas pelo responsável operacional em 26/12/2026.
- Detalhes e limites da declaração: [docs/registro-execucao-n8n.md](docs/registro-execucao-n8n.md).

Nenhuma credencial ou dado de cliente é armazenado como evidência no repositório.
