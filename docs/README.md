# Documentação — Cobranças Inteligentes com n8n

Este diretório reúne os documentos de arquitetura, auditoria, governança e homologação do projeto. O [README principal](../README.md) apresenta a solução, instalação, configuração, execução e distribuição.

## Inventário documental

| Arquivo | Objetivo | Estado |
|---|---|---|
| [arquitetura.md](arquitetura.md) | Arquitetura, componentes, fluxo, estados, API e recuperação | Vigente com histórico técnico |
| [auditoria.md](auditoria.md) | Auditorias técnicas, correções, testes e riscos por versão | Histórico preservado; atualização vigente no início do documento |
| [governanca.md](governanca.md) | Segurança, LGPD, responsabilidades e resposta a incidentes | Diretrizes operacionais |
| [homologacao.md](homologacao.md) | Casos de homologação, critérios e evidências de código | Estado 2.3.2 confirmado pelo responsável |
| [registro-execucao-n8n.md](registro-execucao-n8n.md) | Registro da confirmação operacional de Docker, n8n, backend e integrações Google | Registro vigente de 26/12/2026 |

## Documentos complementares na raiz

- [README.md](../README.md): visão geral, benefícios, requisitos, instalação, configuração e testes.
- [SKILL.md](../SKILL.md): skill operacional para agentes, com regras de segurança, recuperação e validação.
- [CHANGELOG.md](../CHANGELOG.md): histórico de versões e alterações.
- [workflows/cobrancas-inteligentes.json](../workflows/cobrancas-inteligentes.json): workflow n8n importável.
- [n8n-cobrancas-inteligentes.pdf](assets/n8n-cobrancas-inteligentes.pdf): material PDF incluído no pacote de distribuição.

## Critério de evidência

Os testes automatizados, a validação estrutural do workflow, a validação do pacote e a homologação externa são categorias distintas. A homologação operacional de 2.3.2 foi confirmada pelo responsável em 26/12/2026 e está descrita em [registro-execucao-n8n.md](registro-execucao-n8n.md). Nenhum documento deve converter essa confirmação em números de envio, destinatários, resultados financeiros ou telemetria não fornecidos.

## Distribuição

O script `scripts/create-package.ps1` gera o ZIP versionado com a Skill e todos os documentos deste diretório. O pipeline de CI também publica um artefato ZIP da revisão validada.
