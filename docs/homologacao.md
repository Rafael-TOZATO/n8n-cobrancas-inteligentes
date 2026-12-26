# Plano e registro de homologação

## Estado da homologação

A homologação operacional da versão 2.3.2 foi confirmada pelo responsável do projeto em 26/12/2026. O registro consolidado está em [registro-execucao-n8n.md](registro-execucao-n8n.md).

A seção de auditoria local histórica abaixo registra o estado observado antes da conclusão no ambiente operacional. Ela não representa o estado final atual e deve ser interpretada como linha de base histórica, não como pendência aberta.

## Pré-requisitos e controles

- Cópia isolada da planilha para testes.
- Aba `Faturas` com todas as colunas obrigatórias.
- `id_fatura` único.
- Credenciais n8n de Google Sheets e Gmail configuradas no cofre de credenciais.
- Destinatários internos controlados.
- Workflow desativado até a aprovação operacional.
- Backend acessível e protegido por Bearer token.

## Testes automatizados de código

```bash
npm test
npm run validate
```

A validação local registrada para 2.3.2 resultou em 29 testes aprovados, 0 reprovados e workflow estruturalmente válido com 17 nós e 14 fontes de conexão.

## Casos de homologação

| ID | Entrada | Resultado esperado |
|---|---|---|
| H01 | ID ausente | Excluir registro |
| H02 | E-mail inválido | Excluir registro |
| H03 | Cartão automático | Excluir registro |
| H04 | Vencimento futuro | Excluir registro |
| H05 | Status não inadimplente | Excluir registro |
| H06 | Status enviado | Excluir registro |
| H07 | Status processando | Excluir registro |
| H08 | Fatura elegível | Reserva, HTML seguro e envio controlado |
| H09 | Gmail indisponível/timeout | Sem retry automático; `falha_envio` e reconciliação manual |
| H10 | Falha na confirmação | Ocorrência registrada sem reenvio automático |
| H11 | Reexecução após sucesso | Nenhum novo envio |
| C01 | Duas execuções concorrentes | Somente uma reserva cooperativa aceita |
| C02 | Lease expirado | Exigir reconciliação antes de reprocessar |
| C03 | Interrupção após Gmail | Não reenviar; reconciliar planilha |

## Evidência automatizada local — linha de base histórica

Execução `AUDIT-20261225-232-R3`, em 25/12/2026, no ambiente Windows com Node.js 24.20.0:

- `npm test`: 29 testes aprovados, 0 reprovados.
- `npm run validate`: workflow estruturalmente válido, 17 nós e 14 fontes de conexão.
- `git diff --check`: sem erros.
- API em modo produção: `/health` público; endpoints `/v1/*` retornaram 401 sem token e com token inválido; criação/leitura autenticadas funcionaram; token de teste não apareceu nos logs.
- Naquele ambiente de auditoria, Docker/CLI n8n e credenciais OAuth não estavam disponíveis; nenhuma execução externa foi feita naquela sessão.
- O responsável confirmou posteriormente que o ambiente Docker/n8n, backend, Google Sheets, Gmail e workflow foram executados e validados. Essa confirmação posterior está registrada em [registro-execucao-n8n.md](registro-execucao-n8n.md).

## Evidência do pacote 2.3.2

Execução `PACKAGE-20261225-232-R1`, em 25/12/2026:

- Gerado `dist/n8n-cobrancas-inteligentes-2.3.2.zip) e extraído em diretório temporário.
- Manifesto confirmou versão 2.3.2; arquivos obrigatórios de backend, Docker, workflow, testes e documentação estavam presentes; `.env` real não estava incluído.
- No conteúdo extraído: 29 testes aprovados, 0 reprovados; validação estrutural aprovada com 17 nós e 14 fontes de conexão.
- SHA-256 recalculado do ZIP correspondeu a `dist/SHA256SUMS.txt`.

## Critérios permanentes de aprovação

- Todos os testes locais passam.
- API em produção exige Bearer token nos endpoints `/v1/*); `/health` é público.
- O nó Gmail não repete automaticamente resultado ambíguo.
- O workflow versionado não contém credenciais reais.
- Os estados da planilha e backend são verificáveis.
- Falhas são reconciliadas antes de reprocessamento.
- Responsável operacional aprova alterações e ativação.
- Evidências não contêm segredos nem dados pessoais desnecessários.

## Resultado vigente

**Homologação operacional 2.3.2: confirmada pelo responsável em 26/12/2026.**

A confirmação não dispensa revalidação quando houver alteração de código, credenciais, configuração, versão n8n, backend, planilha ou política de envio. Não repetir a homologação sem uma dessas causas ou evidência de regressão.
