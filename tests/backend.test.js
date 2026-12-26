'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Worker } = require('node:worker_threads');
const { CollectionStore } = require('../backend/collection-store');
const { spawn } = require('node:child_process');

function tempDb() {
  return path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'collections-')), 'collection.db');
}

test('imagem do backend usa major Node.js exigido por node:sqlite', () => {
  const requiredMajor = Number(require('../package.json').engines.node.match(/\d+/)[0]);
  const dockerfile = fs.readFileSync(path.resolve(__dirname, '..', 'Dockerfile'), 'utf8');
  const imageMajor = Number(dockerfile.match(/^FROM node:(\d+)/m)?.[1]);
  assert.ok(Number.isInteger(imageMajor) && imageMajor >= requiredMajor);
});

test('claim atomico impede duplicidade real em SQLite', async () => {
  const dbPath = tempDb();
  const store = new CollectionStore(dbPath);
  store.upsertInvoice({
    id_fatura: 'FAT-CONCURRENT',
    nome: 'Teste',
    email: 'teste@example.com',
    forma_pagamento: 'boleto',
    data_vencimento: '2020-01-01',
    status_pagamento: 'inadimplente',
    valor_fatura: 100
  });

  const workers = Array.from({ length: 8 }, (_, index) => new Worker(`
    const { parentPort, workerData } = require('node:worker_threads');
    const { CollectionStore } = require(workerData.module);
    const store = new CollectionStore(workerData.db);
    const result = store.claim(workerData.id, workerData.execution);
    store.close();
    parentPort.postMessage(result);
  `, {
    eval: true,
    workerData: {
      db: dbPath,
      id: 'FAT-CONCURRENT',
      execution: `exec-${index}`,
      module: path.resolve(__dirname, '..', 'backend', 'collection-store')
    }
  }));

  const results = await Promise.all(workers.map((worker) => new Promise((resolve, reject) => {
    worker.once('message', resolve);
    worker.once('error', reject);
  })));

  assert.equal(results.filter((result) => result.claimed).length, 1);
  const invoice = store.get('FAT-CONCURRENT');
  assert.equal(invoice.status_cobranca, 'processando');
  assert.equal(invoice.tentativas_envio, 1);
  store.close();
});

test('confirmacao aceita somente o dono da reserva', () => {
  const store = new CollectionStore(tempDb());
  store.upsertInvoice({
    id_fatura: 'FAT-LEASE',
    nome: 'Teste',
    email: 'teste@example.com',
    forma_pagamento: 'boleto',
    data_vencimento: '2020-01-01',
    status_pagamento: 'inadimplente',
    valor_fatura: 100
  });
  assert.equal(store.claim('FAT-LEASE', 'exec-A').claimed, true);
  assert.equal(store.markSent('FAT-LEASE', 'exec-B').ok, false);
  assert.equal(store.markSent('FAT-LEASE', 'exec-A').ok, true);
  assert.equal(store.get('FAT-LEASE').status_cobranca, 'enviado');
  store.close();
});

test('lease expirado pode ser reconciliado', () => {
  const store = new CollectionStore(tempDb());
  store.upsertInvoice({
    id_fatura: 'FAT-EXPIRE',
    nome: 'Teste',
    email: 'teste@example.com',
    forma_pagamento: 'boleto',
    data_vencimento: '2020-01-01',
    status_pagamento: 'inadimplente',
    valor_fatura: 100
  });
  assert.equal(store.claim('FAT-EXPIRE', 'exec-A', -1).claimed, true);
  const result = store.reconcile();
  assert.equal(result.reconciled, 1);
  assert.equal(store.get('FAT-EXPIRE').status_cobranca, 'falha_envio');
  assert.equal(store.get('FAT-EXPIRE').lease_owner, null);
  store.close();
});

test('falha registrada exige reconciliação e nao reenvia automaticamente', () => {
  const store = new CollectionStore(tempDb());
  store.upsertInvoice({
    id_fatura: 'FAT-FAIL',
    nome: 'Teste',
    email: 'teste@example.com',
    forma_pagamento: 'boleto',
    data_vencimento: '2020-01-01',
    status_pagamento: 'inadimplente',
    valor_fatura: 100
  });
  store.claim('FAT-FAIL', 'exec-A');
  store.markFailed('FAT-FAIL', 'exec-A', 'gmail_failed');
  assert.equal(store.claim('FAT-FAIL', 'exec-B').claimed, false);
  assert.equal(store.get('FAT-FAIL').status_cobranca, 'falha_envio');
  store.close();
});

test('id enviado nao pode ser reservado novamente', () => {
  const store = new CollectionStore(tempDb());
  store.upsertInvoice({
    id_fatura: 'FAT-SENT',
    nome: 'Teste',
    email: 'teste@example.com',
    forma_pagamento: 'boleto',
    data_vencimento: '2020-01-01',
    status_pagamento: 'inadimplente',
    valor_fatura: 100
  });
  store.claim('FAT-SENT', 'exec-A');
  store.markSent('FAT-SENT', 'exec-A');
  assert.equal(store.claim('FAT-SENT', 'exec-B').claimed, false);
  store.close();
});

test('API HTTP local executa health, claim e confirmacao', async (t) => {
  const dbPath = tempDb();
  const port = 18080 + Math.floor(Math.random() * 1000);
  const child = spawn(process.execPath, ['backend/server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
      COLLECTION_DB: dbPath,
      NODE_ENV: 'test'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  t.after(() => child.kill());

  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const health = await fetch(`http://127.0.0.1:${port}/health`);
      if (health.ok) break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  const invoiceResponse = await fetch(`http://127.0.0.1:${port}/v1/invoices`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      id_fatura: 'FAT-API',
      nome: 'Teste',
      email: 'teste@example.com',
      forma_pagamento: 'boleto',
      data_vencimento: '2020-01-01',
      status_pagamento: 'inadimplente',
      valor_fatura: 100
    })
  });
  assert.equal(invoiceResponse.status, 200);

  const claimResponse = await fetch(`http://127.0.0.1:${port}/v1/claims/FAT-API`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ execution_id: 'exec-api' })
  });
  assert.equal(claimResponse.status, 200);

  const sentResponse = await fetch(`http://127.0.0.1:${port}/v1/claims/FAT-API/sent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ execution_id: 'exec-api' })
  });
  assert.equal(sentResponse.status, 200);

  const invoice = await (await fetch(`http://127.0.0.1:${port}/v1/invoices/FAT-API`)).json();
  assert.equal(invoice.status_cobranca, 'enviado');
});

test('API em producao exige token e nao o registra nos logs', async (t) => {
  const dbPath = tempDb();
  const port = 19080 + Math.floor(Math.random() * 1000);
  const token = 'local-test-token-never-log';
  const child = spawn(process.execPath, ['backend/server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
      COLLECTION_DB: dbPath,
      COLLECTION_API_TOKEN: token,
      NODE_ENV: 'production'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let logs = '';
  child.stdout.on('data', (chunk) => { logs += chunk.toString(); });
  child.stderr.on('data', (chunk) => { logs += chunk.toString(); });
  t.after(() => child.kill());

  let health;
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      health = await fetch(`http://127.0.0.1:${port}/health`);
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }

  assert.ok(health, 'API de produção não iniciou');
  assert.equal(health.status, 200);

  const unauthenticated = await fetch(`http://127.0.0.1:${port}/v1/invoices`);
  assert.equal(unauthenticated.status, 401);
  const invalidToken = await fetch(`http://127.0.0.1:${port}/v1/invoices`, {
    headers: { authorization: 'Bearer invalid' }
  });
  assert.equal(invalidToken.status, 401);
  const authorizedWrite = await fetch(`http://127.0.0.1:${port}/v1/invoices`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      id_fatura: 'FAT-PROD-AUTH',
      nome: 'Teste',
      email: 'teste@example.com',
      forma_pagamento: 'boleto',
      data_vencimento: '2020-01-01',
      status_pagamento: 'inadimplente',
      valor_fatura: 100
    })
  });
  assert.equal(authorizedWrite.status, 200);
  const authenticatedRead = await fetch(`http://127.0.0.1:${port}/v1/invoices/FAT-PROD-AUTH`, {
    headers: { authorization: `Bearer ${token}` }
  });
  assert.equal(authenticatedRead.status, 200);
  assert.doesNotMatch(logs, new RegExp(token));
});
