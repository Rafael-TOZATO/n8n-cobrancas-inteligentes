# Changelog

## 2.3.1

- Sincroniza faturas no backend antes da reserva.
- Preserva `id_fatura`, e-mail e dados originais após respostas HTTP.
- Corrige referências das atualizações Google Sheets.
- Garante rotas explícitas de reconciliação após falhas parciais.

## 2.3.0

- Adiciona backend transacional SQLite com operações atômicas.
- Adiciona API HTTP para reserva, confirmação, falha e reconciliação.
- Integra os nós HTTP no workflow n8n.
- Adiciona testes de concorrência real em workers SQLite.

## 2.2.0

- Adiciona lease de reserva com `lease_owner` e `lease_expires_at`.
- Adiciona contador de tentativas e timestamps operacionais.
- Limpa leases em sucesso e falha.
- Bloqueia reconciliação automática de registros `falha_envio`.
- Amplia testes para datas, limites, falha anterior e concorrência cooperativa.
- Documenta a ausência de compare-and-set transacional no Google Sheets.

## 2.1.0

- Adiciona validação estrita de datas e limites de campos.
- Torna os nós Code explícitos por item.
