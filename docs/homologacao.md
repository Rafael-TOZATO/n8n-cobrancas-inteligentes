# Plano de homologação

## Pré-requisitos

- Cópia isolada da planilha.
- Aba `Faturas` com todas as colunas obrigatórias.
- `id_fatura` único.
- Credenciais n8n destinadas a homologação.
- Destinatários internos controlados.
- Workflow desativado até concluir os testes.

## Testes locais

```bash
npm test
npm run validate
```

## Casos obrigatórios

| ID | Entrada | Resultado |
|---|---|---|
| H01 | ID ausente | excluído |
| H02 | e-mail inválido | excluído |
| H03 | cartão automático | excluído |
| H04 | vencimento futuro | excluído |
| H05 | status não inadimplente | excluído |
| H06 | status enviado | excluído |
| H07 | status processando | excluído |
| H08 | fatura elegível | reserva, HTML seguro e envio |
| H09 | Gmail indisponível/timeout | sem retry automático; `falha_envio` e reconciliação manual |
| H10 | falha na confirmação | ocorrência registrada sem reenvio automático |
| H11 | reexecução após sucesso | nenhum novo envio |
| C01 | duas execuções concorrentes | somente uma reserva cooperativa aceita |
| C02 | lease expirado | exige reconciliação antes de reprocessar |
| C03 | interrupção após Gmail | não reenviar; reconciliar planilha |

## Evidência local mais recente

Execução `AUDIT-20261225-232-R3`, em 2026-12-25, das 20:58:22 às 20:58:42 (-03:00). Ambiente Windows, Node.js 24.20.0.

- `npm test`: 29 testes aprovados, 0 reprovados (backend/SQLite persistente, concorrência por workers, API HTTP local, configuração do runtime e workflow).
- `npm run validate`: workflow estruturalmente válido, 17 nós e 14 fontes de conexão.
- `git diff --check`: sem erros.
- API em modo produção: `/health` público; endpoints `/v1/*` retornaram 401 sem token e com token inválido; criação/leitura autenticadas funcionaram; token de teste não apareceu nos logs.
- Docker, CLI n8n e configuração local `.n8n` não estavam disponíveis.
- A release oficial n8n consultada no GitHub era [`3.7.6`](https://github.com/n8n-io/n8n/releases/tag/n8n%403.7.6), mas `n8n@3.7.6` retorna 404 no registry npm; `n8n@latest` no npm é `2.50.20` e declara Node.js `>=24`.
- `npm exec --yes --package=n8n@2.50.20 -- n8n --version` não concluiu nem retornou versão após mais de 180 segundos; a tentativa foi interrompida. Nenhuma instância n8n iniciou.
- Variáveis de OAuth/Google/Gmail e token do backend não estavam configuradas.
- Nenhuma importação/execução do workflow, chamada real ao Google Sheets ou envio de e-mail foi realizada.
- Nenhuma cobrança ou mensagem real foi enviada.

Esses testes locais não constituem homologação externa nem comprovam execução ponta a ponta. Registrar novas execuções com data/hora, versão e resultado; não incluir tokens nem dados pessoais.

## Evidência do pacote 2.3.2

Execução `PACKAGE-20261225-232-R1`, em 2026-12-25, das 20:59:17 às 21:00:17 (-03:00).

- Gerado `dist/n8n-cobrancas-inteligentes-2.3.2.zip` e extraído em diretório temporário.
- Manifesto confirmou `2.3.2`; arquivos obrigatórios de backend, Docker, workflow, testes e documentação estavam presentes; `.env` real não estava incluído.
- No conteúdo extraído: `npm test` 29 aprovados, 0 reprovados; `npm run validate` aprovou 17 nós e 14 fontes de conexão.
- SHA-256 recalculado do ZIP correspondeu a `dist/SHA256SUMS.txt`.

## Aprovação

O ambiente só pode ser aprovado quando:

- todos os testes locais passam;
- API em produção exige Bearer token nos endpoints `/v1/*`; `/health` é público;
- o nó Gmail não repete automaticamente resultado ambíguo;
- o workflow não contém credenciais reais;
- os estados da planilha são verificáveis;
- nenhum destinatário externo recebeu dados reais;
- falhas foram simuladas e reconciliadas;
- responsáveis de operação aprovaram a ativação.
