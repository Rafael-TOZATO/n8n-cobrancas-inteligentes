# Registro de execução e homologação n8n

- Projeto: `n8n-cobrancas-inteligentes`
- Versão de código: `2.3.2`
- Data do registro: 26/12/2026
- Responsável pela confirmação: operador/proprietário do projeto

## Declaração de execução

Em 26/12/2026, o responsável pelo projeto confirmou expressamente que as operações pendentes anteriormente discutidas já haviam sido executadas e validadas no ambiente n8n. A confirmação abrange:

| Componente | Situação registrada |
|---|---|
| Docker e Docker Compose | Instalados, configurados e operacionais, conforme confirmação do responsável |
| Stack e persistência | Ambiente existente preservado e em execução, conforme confirmação do responsável |
| n8n | Instância acessível e workflow configurado, executado e validado, conforme confirmação do responsável |
| Backend de cobranças | Configurado e validado, conforme confirmação do responsável |
| Google Cloud OAuth | Cliente OAuth para aplicação web criado e salvo |
| Google Sheets OAuth2 | Integração configurada e validada, conforme confirmação do responsável |
| Gmail OAuth2 | Integração configurada e validada, conforme confirmação do responsável |
| Workflow de cobranças | Execução e validação confirmadas pelo responsável |
| Código 2.3.2 | PR #11 integrado à branch `main` |

## Contexto e rastreabilidade

O histórico do projeto contém capturas da interface Google Auth Platform com o cliente OAuth web `n8n-local-homologacao` salvo e a sessão GitHub Copilot Cloud identificada como `retorno de onde paramos no n8n`. O responsável confirmou posteriormente que as operações de ambiente e integrações já estavam concluídas e validadas.

A captura do cliente OAuth comprova a criação/salvamento do cliente no Google Cloud, mas não expõe nem deve expor Client Secret. A declaração do responsável é a fonte para o estado de execução integrada das credenciais, workflow, Docker e backend.

## Evidência automatizada do código 2.3.2

A validação local registrada na auditoria da versão 2.3.2 apresentou:

- `npm test`: 29 testes aprovados e 0 reprovados.
- `npm run validate`: workflow estruturalmente válido, 17 nós e 14 fontes de conexão.
- `git diff --check`: sem erros.
- Testes de API em modo produção: `/health` público; endpoints `/v1/*` protegidos por Bearer; gravação e leitura autenticadas aprovadas.
- Pacote 2.3.2 extraído e testado; SHA-256 conferido com o manifesto do pacote.

Esses resultados são evidências de validação de código e pacote. A homologação externa n8n/Google/Gmail é registrada separadamente com base na confirmação explícita do responsável.

## Segurança e limites da evidência

- Nenhum token, Client Secret, senha, arquivo `.env`, dado de cliente ou conteúdo financeiro foi incluído neste registro.
- Não são publicados endereços privados de callback, IDs de planilha, destinatários ou IDs de credenciais.
- Não se afirma quantidade de e-mails enviados, entrega a destinatários externos ou resultado financeiro, pois esses dados não foram fornecidos para publicação.
- O workflow versionado permanece desativado por padrão. A ativação em produção continua sujeita aos controles de mudança e autorização do responsável.
- Em caso de timeout Gmail, verificar a pasta Enviados e reconciliar antes de reprocessar; não há garantia de entrega exatamente uma vez.

## Resultado

**Homologação operacional declarada como executada e validada pelo responsável do projeto em 26/12/2026.**

Este registro consolida a confirmação do operador com as evidências técnicas já versionadas da implementação 2.3.2. Qualquer nova alteração funcional deve ser validada de acordo com o procedimento da skill e do plano de homologação.
