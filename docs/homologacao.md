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
| H09 | Gmail indisponível | retentativas e `falha_envio` |
| H10 | falha na confirmação | ocorrência registrada sem reenvio automático |
| H11 | reexecução após sucesso | nenhum novo envio |
| C01 | duas execuções concorrentes | somente uma reserva cooperativa aceita |
| C02 | lease expirado | exige reconciliação antes de reprocessar |
| C03 | interrupção após Gmail | não reenviar; reconciliar planilha |

## Aprovação

O ambiente só pode ser aprovado quando:

- todos os testes locais passam;
- o workflow não contém credenciais reais;
- os estados da planilha são verificáveis;
- nenhum destinatário externo recebeu dados reais;
- falhas foram simuladas e reconciliadas;
- responsáveis de operação aprovaram a ativação.
