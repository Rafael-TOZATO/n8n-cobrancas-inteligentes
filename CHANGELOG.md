# Changelog

## 2.3.3 — Correção de distribuição Agensi

- Remove instruções de clonagem do GitHub do README; a instalação parte dos arquivos do pacote fornecido pela plataforma.
- Publica o ZIP com `SKILL.md` diretamente na raiz, sem diretório externo.
- Declara a versão da skill explicitamente como 2.3.3 e mantém a versão do projeto alinhada.
- Preserva o banner e os demais recursos do projeto.


## 2.3.2

- Alinha a imagem do backend ao requisito de Node.js 24 (`node:sqlite`).
- Desativa retentativas automáticas do Gmail para evitar duplicidade quando o resultado do envio é ambíguo.
- Preserva o contexto antes do claim e registra no backend falhas no claim/reserva da planilha.
- Exige reconciliação operacional antes de reprocessar um envio com falha ou timeout.
- Gera versão do ZIP e validação do workflow com base em `package.json`.
- Fixa a imagem oficial n8n em `3.7.6` e habilita permissões seguras do arquivo de configuração.
- Corrige a montagem do workflow no Docker Compose para usar `workflows/cobrancas-inteligentes.json`.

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

## Documentação e distribuição — 2026-12-26

- README reorganizado com apresentação técnica e comercial objetiva, badges alinhadas, requisitos, instalação, configuração, schema, API, testes e índice documental.
- Adicionado inventário completo dos documentos em `docs/README.md`.
- Histórico de auditoria e arquitetura contextualizados para distinguir observações antigas da homologação operacional confirmada pelo responsável.
- Registro de execução n8n e homologação incluído no pacote.
- Script de distribuição atualizado para incluir changelog e manifesto com o estado operacional registrado.
- CI atualizado para gerar ZIP completo e publicar o pacote e seu SHA-256 como artefato.


## 2.3.2 — Padronização estrutural

- Padroniza a identidade pública como **Cobranças Inteligentes com n8n** sem alterar o slug do repositório.
- Move o workflow para `workflows/cobrancas-inteligentes.json` e centraliza o PDF e o storyboard em `docs/assets/`.
- Atualiza referências da skill, documentação, testes, validação estrutural e empacotamento.
- Preserva integralmente os bytes do storyboard utilizado no banner.
