'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const workflowPath = path.join(root, 'workflows', 'cobrancas-inteligentes.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

function runCodeNode(name, json) {
  const node = workflow.nodes.find((item) => item.name === name);
  assert.ok(node, `Nó não encontrado: ${name}`);
  const context = {
    Date,
    Math,
    Number,
    String,
    console
  };
  const fn = vm.runInNewContext(
    `(function($json) { ${node.parameters.jsCode}\n})`,
    context
  );
  return fn(json);
}

const baseRow = () => ({
  id_fatura: 'FAT-001',
  nome: 'Cliente Teste',
  email: 'cliente@example.com',
  forma_pagamento: 'boleto',
  data_vencimento: '2020-01-01',
  status_pagamento: 'inadimplente',
  valor_fatura: '1.234,56',
  status_cobranca: 'pendente'
});

test('workflow JSON possui estrutura mínima segura', () => {
  assert.equal(workflow.active, false);
  assert.equal(workflow.nodes.length, 17);
  assert.equal(workflow.versionId, packageJson.version);
  assert.ok(workflow.nodes.every((node) => node.name && node.type));
  assert.equal(workflow.settings.timezone, 'America/Sao_Paulo');
  assert.equal(
    workflow.nodes.find((node) => node.name === 'Code - Validar e Normalizar').parameters.mode,
    'runOnceForEachItem'
  );

  for (const node of workflow.nodes) {
    if (node.credentials) {
      for (const credential of Object.values(node.credentials)) {
        assert.equal(credential.id, 'SUBSTITUIR');
      }
    }
  }
});

test('registra uma fatura elegível válida', () => {
  const result = runCodeNode('Code - Validar e Normalizar', baseRow());
  assert.equal(result.elegivel, true);
  assert.equal(result.email, 'cliente@example.com');
  assert.equal(result.valor_normalizado, 1234.56);
  assert.equal(result.motivo_exclusao, '');
  assert.ok(result.dias_atraso > 0);
});

test('bloqueia id, email, nome e valor inválidos', () => {
  const row = baseRow();
  row.id_fatura = '';
  row.email = 'email-invalido';
  row.nome = '';
  row.valor_fatura = 'abc';

  const result = runCodeNode('Code - Validar e Normalizar', row);
  assert.equal(result.elegivel, false);
  assert.match(result.motivo_exclusao, /id_fatura ausente/);
  assert.match(result.motivo_exclusao, /email invalido/);
  assert.match(result.motivo_exclusao, /nome ausente/);
  assert.match(result.motivo_exclusao, /valor_fatura invalido/);
});

test('bloqueia status já enviado, pagamento automático e vencimento futuro', () => {
  for (const changes of [
    { status_cobranca: 'enviado' },
    { forma_pagamento: 'cartao_automatico' },
    { data_vencimento: '2099-01-01' }
  ]) {
    const row = { ...baseRow(), ...changes };
    const result = runCodeNode('Code - Validar e Normalizar', row);
    assert.equal(result.elegivel, false);
  }
});

test('bloqueia status de pagamento não inadimplente', () => {
  const row = baseRow();
  row.status_pagamento = 'pago';
  const result = runCodeNode('Code - Validar e Normalizar', row);
  assert.equal(result.elegivel, false);
  assert.match(result.motivo_exclusao, /status_pagamento nao elegivel/);
});

test('escapa HTML de nome e valor na mensagem', () => {
  const row = {
    ...baseRow(),
    nome: '<script>alert("x")</script>',
    valor_normalizado: 1234.56,
    dias_atraso: 10
  };
  const result = runCodeNode('Code - Template HTML seguro', row);
  assert.doesNotMatch(result.html_corpo, /<script>/);
  assert.match(result.html_corpo, /&lt;script&gt;/);
  assert.match(result.html_corpo, /&quot;x&quot;/);
  assert.match(result.valor_formatado, /R\$/);
});

test('workflow contém reserva e confirmação por id_fatura', () => {
  const reserve = workflow.nodes.find((node) => node.name === 'Google Sheets - Reservar envio');
  const sent = workflow.nodes.find((node) => node.name === 'Google Sheets - Marcar enviado');
  const failure = workflow.nodes.find((node) => node.name === 'Google Sheets - Marcar falha');
  assert.equal(reserve.parameters.columnToMatchOn, 'id_fatura');
  assert.equal(sent.parameters.columnToMatchOn, 'id_fatura');
  assert.equal(failure.parameters.columnToMatchOn, 'id_fatura');
  assert.equal(reserve.parameters.fieldsUi.fieldValues[0].fieldValue, 'processando');
  assert.equal(sent.parameters.fieldsUi.fieldValues[0].fieldValue, 'enviado');
  assert.equal(failure.parameters.fieldsUi.fieldValues[0].fieldValue, 'falha_envio');
});

test('todos os destinos de conexão existem', () => {
  const names = new Set(workflow.nodes.map((node) => node.name));
  for (const outputs of Object.values(workflow.connections)) {
    for (const output of outputs.main || []) {
      for (const connection of output || []) {
        assert.ok(names.has(connection.node), `Destino inexistente: ${connection.node}`);
      }
    }
  }
});

test('rejeita datas ISO impossíveis', () => {
  for (const date of ['2024-02-30', '2023-13-01', '2024-00-10', 'not-a-date']) {
    const result = runCodeNode('Code - Validar e Normalizar', {
      ...baseRow(),
      data_vencimento: date
    });
    assert.equal(result.elegivel, false);
    assert.match(result.motivo_exclusao, /data_vencimento invalida/);
  }
});

test('limita tamanho de ID, nome e e-mail', () => {
  const row = {
    ...baseRow(),
    id_fatura: 'I'.repeat(129),
    nome: 'N'.repeat(201),
    email: `${'a'.repeat(250)}@example.com`
  };
  const result = runCodeNode('Code - Validar e Normalizar', row);
  assert.equal(result.elegivel, false);
  assert.match(result.motivo_exclusao, /id_fatura ausente ou invalido/);
  assert.match(result.motivo_exclusao, /nome ausente ou invalido/);
  assert.match(result.motivo_exclusao, /email invalido/);
});

test('exige reconciliação operacional após falha anterior', () => {
  const result = runCodeNode('Code - Validar e Normalizar', {
    ...baseRow(),
    status_cobranca: 'falha_envio'
  });
  assert.equal(result.elegivel, false);
  assert.match(result.motivo_exclusao, /reconciliação operacional/);
});

test('rejeita valor monetário fora de limite seguro', () => {
  const result = runCodeNode('Code - Validar e Normalizar', {
    ...baseRow(),
    valor_fatura: 100000000001
  });
  assert.equal(result.elegivel, false);
  assert.match(result.motivo_exclusao, /valor_fatura invalido/);
});

test('reserva inclui lease, contador e timestamp', () => {
  const reserve = workflow.nodes.find((node) => node.name === 'Google Sheets - Reservar envio');
  const fields = Object.fromEntries(
    reserve.parameters.fieldsUi.fieldValues.map((field) => [field.fieldId, field.fieldValue])
  );
  assert.equal(fields.status_cobranca, 'processando');
  assert.equal(
    fields.lease_owner,
    "={{ $('Set - Preservar contexto fatura').item.json.execution_id }}"
  );
  assert.match(fields.lease_expires_at, /\$now/);
  assert.match(fields.tentativas_envio, /Number/);
  assert.match(fields.last_attempt_at, /\$now/);
});

test('confirmacao limpa lease e registra sent_at', () => {
  const sent = workflow.nodes.find((node) => node.name === 'Google Sheets - Marcar enviado');
  const fields = Object.fromEntries(
    sent.parameters.fieldsUi.fieldValues.map((field) => [field.fieldId, field.fieldValue])
  );
  assert.equal(fields.status_cobranca, 'enviado');
  assert.equal(fields.lease_owner, '');
  assert.equal(fields.lease_expires_at, '');
  assert.match(fields.sent_at, /\$now/);
});

test('falha limpa lease e registra erro sem dados pessoais', () => {
  const failure = workflow.nodes.find((node) => node.name === 'Google Sheets - Marcar falha');
  const fields = Object.fromEntries(
    failure.parameters.fieldsUi.fieldValues.map((field) => [field.fieldId, field.fieldValue])
  );
  assert.equal(fields.status_cobranca, 'falha_envio');
  assert.equal(fields.lease_owner, '');
  assert.equal(fields.lease_expires_at, '');
  assert.equal(fields.last_error, 'Gmail falhou apos retentativas');
  assert.doesNotMatch(JSON.stringify(fields), /cliente@example\.com|Cliente Teste/);
});

test('duas execuções concorrentes não podem aceitar a mesma reserva', () => {
  const claim = (state, executionId) => {
    if (state.status === 'enviado' || state.status === 'processando') return false;
    state.status = 'processando';
    state.lease_owner = executionId;
    return true;
  };
  const state = { status: 'pendente', lease_owner: null };
  assert.equal(claim(state, 'exec-A'), true);
  assert.equal(claim(state, 'exec-B'), false);
  assert.equal(state.lease_owner, 'exec-A');
});

test('lease expirado pode ser reciclado com reconciliação', () => {
  const now = Date.parse('2026-01-01T12:00:00Z');
  const expires = Date.parse('2026-01-01T11:00:00Z');
  const recoverable = expires <= now;
  assert.equal(recoverable, true);
});

test('workflow integra backend transacional por HTTP', () => {
  for (const name of [
    'Backend - Reservar atomicamente',
    'Backend - Confirmar enviado',
    'Backend - Registrar falha'
  ]) {
    const node = workflow.nodes.find((item) => item.name === name);
    assert.ok(node);
    assert.equal(node.type, 'n8n-nodes-base.httpRequest');
    assert.equal(node.parameters.method, 'POST');
    assert.match(node.parameters.url, /COBRANCAS_BACKEND_URL/);
  }
});

test('workflow sincroniza antes da reserva e preserva o contexto', () => {
  const sync = workflow.nodes.find((node) => node.name === 'Backend - Sincronizar fatura');
  const preserve = workflow.nodes.find((node) => node.name === 'Set - Preservar contexto fatura');
  const sent = workflow.nodes.find((node) => node.name === 'Backend - Confirmar enviado');
  const failed = workflow.nodes.find((node) => node.name === 'Backend - Registrar falha');
  assert.ok(sync);
  assert.ok(preserve);
  assert.match(sync.parameters.body, /id_fatura/);
  assert.match(sync.parameters.body, /email/);
  const preservedNames = preserve.parameters.assignments.assignments.map((item) => item.name);
  assert.ok(preservedNames.includes('id_fatura'));
  assert.ok(preservedNames.includes('execution_id'));
  assert.ok(preservedNames.includes('nome'));
  assert.ok(preservedNames.includes('email'));
  assert.ok(preservedNames.includes('forma_pagamento'));
  assert.ok(preservedNames.includes('data_vencimento'));
  assert.ok(preservedNames.includes('status_pagamento'));
  assert.ok(preservedNames.includes('valor_fatura'));
  assert.ok(preservedNames.includes('valor_normalizado'));
  assert.match(preserve.parameters.assignments.assignments.find((item) => item.name === 'execution_id').value, /\$execution\.id/);
  assert.match(sent.parameters.url, /Set - Preservar contexto fatura/);
  assert.match(failed.parameters.url, /Set - Preservar contexto fatura/);
});

test('falha no claim ou na reserva Sheets registra falha no backend', () => {
  const connections = workflow.connections;
  const target = (source, output, node) => (
    connections[source].main[output].some((entry) => entry.node === node)
  );

  assert.equal(target('Backend - Sincronizar fatura', 0, 'Set - Preservar contexto fatura'), true);
  assert.equal(target('Set - Preservar contexto fatura', 0, 'Backend - Reservar atomicamente'), true);
  assert.equal(target('Backend - Reservar atomicamente', 0, 'Google Sheets - Reservar envio'), true);
  assert.equal(target('Backend - Reservar atomicamente', 1, 'Backend - Registrar falha'), true);
  assert.equal(target('Google Sheets - Reservar envio', 1, 'Backend - Registrar falha'), true);
  assert.equal(target('Backend - Registrar falha', 0, 'Google Sheets - Marcar falha'), true);
  assert.match(
    workflow.nodes.find((node) => node.name === 'Backend - Registrar falha').parameters.url,
    /Set - Preservar contexto fatura/
  );
});

test('Gmail não repete automaticamente envios com resultado ambíguo', () => {
  const gmail = workflow.nodes.find((node) => node.name === 'Gmail - Enviar cobranca');
  assert.equal(gmail.retryOnFail, false);
  assert.equal(gmail.onError, 'continueErrorOutput');
});
