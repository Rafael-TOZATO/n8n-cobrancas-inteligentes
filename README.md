<p align="center">
  <img src="./docs/assets/storyboard-cobrancas-inteligentes.gif" alt="Cobranças Inteligentes — automação de cobrança com n8n" width="100%">
</p>

<p align="center">
  <a href="https://github.com/Rafael-TOZATO/n8n-cobrancas-inteligentes/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Rafael-TOZATO/n8n-cobrancas-inteligentes/ci.yml?branch=main&style=for-the-badge&label=CI" alt="CI status"></a>
  <img src="https://img.shields.io/badge/Vers%C3%A3o-2.3.2-2563EB?style=for-the-badge" alt="Versão 2.3.2">
  <img src="https://img.shields.io/badge/Node.js-24%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js 24+">
  <img src="https://img.shields.io/badge/n8n-3.7.6-FF6584?style=for-the-badge&logo=n8n&logoColor=white" alt="n8n 3.7.6">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Google%20Sheets-OAuth2-34A853?style=flat-square&logo=googlesheets&logoColor=white" alt="Google Sheets OAuth2">
  <img src="https://img.shields.io/badge/Gmail-OAuth2-EA4335?style=flat-square&logo=gmail&logoColor=white" alt="Gmail OAuth2">
  <img src="https://img.shields.io/badge/SQLite-Transacional-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite transacional">
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker Compose">
</p>

# Cobranças Inteligentes com n8n

**Automação controlada de cobranças por e-mail**, integrando n8n, Google Sheets, Gmail e um backend transacional SQLite. O projeto organiza a elegibilidade das faturas, controla reservas de envio e registra estados operacionais para reduzir reprocessamentos e risco de mensagens duplicadas.

> Solução técnica para equipes que precisam padronizar rotinas de cobrança, aumentar rastreabilidade e manter supervisão operacional sobre os envios.

## Visão geral

| Item | Estado |
|---|---|
| Versão do projeto | `2.3.2` |
| Orquestração | n8n 3.7.6, conforme configuração versionada |
| Backend | Node.js 24+ e SQLite |
| Integrações | Google Sheets OAuth2 e Gmail OAuth2 |
| Homologação operacional | Confirmada pelo responsável em 26/12/2026 |
| Testes locais registrados | 29 aprovados, 0 reprovados |
| Validação estrutural registrada | 17 nós e 14 fontes de conexão |
| Workflow no repositório | Desativado por padrão |

**Rastreabilidade:** a execução e validação do ambiente Docker, n8n, backend, Google Sheets, Gmail e workflow foram confirmadas pelo responsável operacional. O registro distingue essa declaração dos testes automatizados de código e pacote. Consulte [Registro de execução e homologação](docs/registro-execucao-n8n.md).

## Benefícios e recursos

- **Triagem de faturas:** valida identificador, destinatário, nome, vencimento, valor e status.
- **Regras de elegibilidade:** exclui pagamentos automáticos por cartão, vencimentos futuros e registros já enviados ou em processamento.
- **Reserva transacional:** utiliza SQLite e transações `BEGIN IMMEDIATE` para controlar concorrência por `id_fatura`.
- **Rastreabilidade:** registra tentativas, leases, timestamps e estados de cobrança.
- **Proteção contra duplicidade:** desativa repetição automática do Gmail em caso de erro ou timeout ambíguo.
- **Reconciliação operacional:** exige conferência antes de liberar novo processamento após falhas.
- **Conteúdo seguro:** sanitiza dados usados no HTML da mensagem.
- **Integração controlada:** mantém credenciais Google no armazenamento seguro do n8n, fora do workflow versionado.

## Arquitetura

~~~text
Schedule Trigger
  -> Google Sheets: leitura da aba Faturas
  -> Validar e normalizar registros
  -> Filtrar faturas elegíveis
  -> Backend: sincronizar e reservar por id_fatura
  -> Google Sheets: marcar processando
  -> Preparar HTML seguro
  -> Gmail: tentativa sem retry automático
       -> Backend: confirmar enviado ou registrar falha
       -> Google Sheets: atualizar estado
  -> Auditoria e reconciliação operacional
~~~

O backend SQLite é o mecanismo autoritativo de reserva. O Google Sheets mantém os dados e o espelho operacional dos estados. O Gmail não oferece chave de idempotência para este fluxo; por isso, um timeout não deve provocar reenvio automático.

Detalhamento: [Arquitetura e recuperação](docs/arquitetura.md).

## Requisitos

- Docker Engine e Docker Compose.
- Node.js 24 ou superior para execução e testes locais do backend.
- Credenciais Google Sheets OAuth2 e Gmail OAuth2 configuradas no n8n.
- Planilha com aba `Faturas` e identificador único `id_fatura`.
- Token forte para autenticação do backend.

## Instalação com Docker Compose

1. Clone o repositório e entre na pasta do projeto.
2. Crie o arquivo de ambiente a partir do exemplo.
3. Gere um token aleatório forte e configure `COLLECTION_API_TOKEN` no arquivo `.env`.
4. Inicie os serviços.

**Windows PowerShell**

~~~powershell
git clone https://github.com/Rafael-TOZATO/n8n-cobrancas-inteligentes.git
Set-Location n8n-cobrancas-inteligentes
Copy-Item .env.example .env
# Edite .env e substitua o placeholder por um token forte.
docker compose up --build -d
~~~

**Linux/macOS**

~~~bash
git clone https://github.com/Rafael-TOZATO/n8n-cobrancas-inteligentes.git
cd n8n-cobrancas-inteligentes
cp .env.example .env
# Edite .env e substitua o placeholder por um token forte.
docker compose up --build -d
~~~

O Compose publica o backend em `127.0.0.1:8080` e o n8n em `127.0.0.1:5678`, mantendo os volumes persistentes `collection-data` e `n8n-data`. Não remova esses volumes durante manutenção sem procedimento de backup e recuperação.

## Configuração do workflow

1. Acesse a instância n8n em `http://127.0.0.1:5678`.
2. Importe `workflows/cobrancas-inteligentes.json`.
3. Configure o ID da planilha nos nós Google Sheets.
4. Associe as credenciais Google Sheets OAuth2 e Gmail OAuth2 existentes no cofre do n8n.
5. Confirme que a aba da planilha se chama `Faturas`.
6. Confira o mapeamento dos campos e a unicidade de `id_fatura`.
7. Execute os cenários de homologação em ambiente isolado, com dados fictícios e destinatários internos controlados.
8. Revise os estados no backend e na planilha antes de qualquer ativação operacional.

O workflow versionado permanece desativado por padrão. A confirmação de homologação não substitui o controle de mudança e a aprovação do responsável pela operação.

## Estrutura da planilha

| Campo | Tipo | Finalidade |
|---|---|---|
| `id_fatura` | Texto único | Chave de identificação e atualização |
| `nome` | Texto | Personalização da mensagem |
| `email` | E-mail | Destinatário validado |
| `forma_pagamento` | Texto | Identifica pagamento automático |
| `data_vencimento` | Data | Cálculo de vencimento e atraso |
| `status_pagamento` | Texto | Elegibilidade, esperado `inadimplente` |
| `valor_fatura` | Número/texto | Valor formatado em BRL |
| `status_cobranca` | Texto | `pendente`, `processando`, `enviado`, `falha_envio` |
| `lease_owner` | Texto | Execução proprietária da reserva |
| `lease_expires_at` | ISO 8601 | Expiração do lease |
| `tentativas_envio` | Número | Contador de tentativas |
| `last_attempt_at` | ISO 8601 | Última tentativa |
| `sent_at` | ISO 8601 | Confirmação de envio |
| `last_error` | Texto | Categoria funcional da falha |

## Backend e API

O backend utiliza SQLite persistente e operações transacionais para sincronização, reserva, confirmação, falha e reconciliação.

| Endpoint | Função |
|---|---|
| `GET /health` | Verificação de disponibilidade |
| `POST /v1/invoices` | Sincronizar fatura |
| `POST /v1/claims/{id_fatura}` | Reservar fatura |
| `POST /v1/claims/{id_fatura}/sent` | Confirmar envio |
| `POST /v1/claims/{id_fatura}/failed` | Registrar falha |
| `POST /v1/reconcile` | Reconciliar leases expirados |

Em produção, `/health` é público e as rotas `/v1/*` exigem token Bearer. Nunca publique o token em workflow, README, logs ou commits.

## Testes e validação

Requer Node.js 24+.

~~~bash
npm test
npm run validate
npm run test:backend
git diff --check
~~~

O pipeline GitHub Actions executa os testes, valida o workflow, valida os testes de backend e verifica whitespace. O pacote ZIP é gerado como artefato de CI a partir da mesma revisão validada.

## Documentação do projeto

| Documento | Conteúdo |
|---|---|
| [Índice documental](docs/README.md) | Inventário e navegação da documentação |
| [Arquitetura](docs/arquitetura.md) | Componentes, fluxo, estados, API e recuperação |
| [Auditoria técnica](docs/auditoria.md) | Histórico de auditorias, correções e riscos |
| [Governança e LGPD](docs/governanca.md) | Segurança, privacidade, responsabilidades e incidentes |
| [Plano de homologação](docs/homologacao.md) | Casos de teste, critérios e situação vigente |
| [Registro de execução n8n](docs/registro-execucao-n8n.md) | Confirmação operacional e limites das evidências |
| [Skill para Agents](SKILL.md) | Instruções de operação e manutenção por agentes |
| [Changelog](CHANGELOG.md) | Histórico de versões e alterações |

## Pacote de distribuição

O pacote mantém uma pasta raiz única e organiza o workflow em `workflows/`, os scripts em `scripts/`, os testes em `tests/`, o backend em `backend/` e a documentação e mídias em `docs/` e `docs/assets/`. O storyboard original é utilizado no banner sem alteração dos bytes da imagem.

O pacote de distribuição inclui workflow, backend, Docker Compose, testes, documentação completa, Skill, PDF de apresentação e identidade visual do projeto. Não inclui credenciais reais nem arquivo `.env`.

- Versão: `2.3.2`
- Arquivo: `n8n-cobrancas-inteligentes-2.3.2.zip`
- Integridade: SHA-256 disponibilizado junto ao pacote.
- Download: consulte a seção **Actions → CI → Artifacts** da execução mais recente aprovada.

## Segurança, operação e limites

- Não versionar credenciais, tokens, dados reais ou planilhas de produção.
- Manter privilégios mínimos e separar desenvolvimento, homologação e produção.
- Não interpretar o status `enviado` como confirmação de pagamento recebido.
- Não repetir automaticamente um envio Gmail com resultado ambíguo.
- Verificar a pasta Enviados e reconciliar backend e planilha antes de reprocessar.
- Definir finalidade, base legal, retenção e transparência de dados pessoais conforme a governança da organização.
- A entrega exatamente uma vez não é garantida porque o Gmail não oferece chave de idempotência para este fluxo.

## Licenciamento e uso comercial

O repositório apresenta a implementação e sua documentação técnica. Condições de licenciamento, redistribuição, implantação em terceiros e suporte comercial devem ser acordadas com o titular do projeto antes de qualquer comercialização ou sublicenciamento.

---

<p align="center">
  <strong>Cobranças Inteligentes · Automação rastreável, controle operacional e integração segura.</strong>
</p>
