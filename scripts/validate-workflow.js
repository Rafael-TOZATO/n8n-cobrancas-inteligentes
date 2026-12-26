'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const workflowPath = path.join(root, 'workflows', 'cobrancas-inteligentes.json');
const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8'));
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const errors = [];
const nodeNames = new Set(workflow.nodes.map((node) => node.name));
const requiredNodes = [
  'Schedule Trigger',
  'Google Sheets - Ler Faturas',
  'Code - Validar e Normalizar',
  'Filter - Apenas elegiveis',
  'Google Sheets - Reservar envio',
  'Backend - Reservar atomicamente',
  'Backend - Sincronizar fatura',
  'Set - Preservar contexto fatura',
  'Code - Template HTML seguro',
  'Gmail - Enviar cobranca',
  'Backend - Confirmar enviado',
  'Backend - Registrar falha',
  'Google Sheets - Marcar enviado',
  'Google Sheets - Marcar falha'
];

for (const name of requiredNodes) {
  if (!nodeNames.has(name)) errors.push(`Nó obrigatório ausente: ${name}`);
}

if (workflow.active !== false) {
  errors.push('O workflow precisa permanecer desativado até homologação');
}

if (workflow.versionId !== packageJson.version) {
  errors.push(`Versão do workflow deve corresponder ao package.json (${packageJson.version})`);
}

const validationNode = workflow.nodes.find((node) => node.name === 'Code - Validar e Normalizar');
if (!validationNode || validationNode.parameters.mode !== 'runOnceForEachItem') {
  errors.push('Code - Validar e Normalizar deve usar runOnceForEachItem');
}

for (const node of workflow.nodes) {
  if (node.credentials) {
    for (const credential of Object.values(node.credentials)) {
      if (credential.id === 'SUBSTITUIR') {
        // Placeholder intentional; the workflow must not contain secret values.
      }
    }
  }
  const serialized = JSON.stringify(node);
  if (/AIza[0-9A-Za-z_-]{20,}|gh[pousr]_[A-Za-z0-9_]{20,}|Bearer\s+[A-Za-z0-9._~-]+/i.test(serialized)) {
    errors.push(`Possível credencial em texto no nó: ${node.name}`);
  }
}

for (const [source, outputs] of Object.entries(workflow.connections)) {
  if (!nodeNames.has(source)) errors.push(`Origem de conexão inexistente: ${source}`);
  for (const output of outputs.main || []) {
    for (const connection of output || []) {
      if (!nodeNames.has(connection.node)) {
        errors.push(`Destino de conexão inexistente: ${connection.node}`);
      }
    }
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`Workflow válido: ${workflow.nodes.length} nós, ${Object.keys(workflow.connections).length} fontes de conexão.`);
