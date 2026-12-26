# Governança, segurança e LGPD

## Controles mínimos

- Privilégio mínimo em planilha e contas n8n.
- Separação entre desenvolvimento, homologação e produção.
- Aprovação humana antes da ativação.
- Identificador único e não reutilizável por fatura.
- Retenção definida para logs e registros de execução.
- Sanitização de logs para evitar e-mails, nomes e valores reais.
- Procedimento de exclusão, correção e reclamação de titulares.

## Dados pessoais

Os campos operacionais podem conter nome, e-mail e dados financeiros. A base legal, finalidade, política de retenção e transparência devem ser aprovadas pelo responsável jurídico ou pelo encarregado da organização.

## Responsabilidades

| Responsável | Responsabilidade |
|---|---|
| Operação | ativação, monitoramento e tratamento de falhas |
| Financeiro | elegibilidade e validação dos dados |
| Segurança | credenciais, acesso e logs |
| Privacidade/LGPD | finalidade, direitos e retenção |
| TI | recuperação e disponibilidade |

## Incidentes

Em disparo incorreto, falha de atualização ou exposição de dados:

1. desativar o workflow;
2. preservar evidências necessárias;
3. bloquear novos disparos;
4. identificar registros envolvidos;
5. reconciliar estados sem reenviar automaticamente;
6. aplicar processo de notificação conforme política aplicável;
7. registrar causa raiz e correção.

## Resultado de envio ambíguo

Um erro ou timeout do Gmail não prova que a mensagem não foi aceita. O workflow não faz retry automático nessa etapa; marca o envio para reconciliação e bloqueia nova reserva. A operação deve verificar a pasta Enviados e reconciliar backend e planilha antes de qualquer reprocessamento. Como o Gmail não oferece idempotência para este fluxo, entrega exatamente uma vez não pode ser garantida.
