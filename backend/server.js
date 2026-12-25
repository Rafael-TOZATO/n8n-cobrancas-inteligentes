'use strict';

const http = require('node:http');
const { URL } = require('node:url');
const { CollectionStore } = require('./collection-store');

const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '127.0.0.1';
const databasePath = process.env.COLLECTION_DB || 'collection.db';
const apiToken = process.env.COLLECTION_API_TOKEN || '';

const store = new CollectionStore(databasePath);

function sendJson(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  });
  response.end(JSON.stringify(body));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error('request_too_large'));
        request.destroy();
      }
    });
    request.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('invalid_json'));
      }
    });
  });
}

function authorized(request) {
  if (!apiToken) return process.env.NODE_ENV !== 'production';
  const authorization = request.headers.authorization || '';
  return authorization === `Bearer ${apiToken}`;
}

function validateInvoice(body) {
  if (!body || typeof body !== 'object') return 'invalid_body';
  if (!body.id_fatura || String(body.id_fatura).length > 128) return 'invalid_id';
  if (body.email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(body.email))) return 'invalid_email';
  return null;
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
    if (request.method === 'GET' && url.pathname === '/health') {
      sendJson(response, 200, { status: 'ok' });
      return;
    }
    if (!authorized(request)) {
      sendJson(response, 401, { error: 'unauthorized' });
      return;
    }

    if (request.method === 'POST' && url.pathname === '/v1/invoices') {
      const body = await readJson(request);
      const error = validateInvoice(body);
      if (error) {
        sendJson(response, 400, { error });
        return;
      }
      const result = store.upsertInvoice({
        id_fatura: String(body.id_fatura).trim(),
        nome: body.nome ? String(body.nome).slice(0, 200) : '',
        email: body.email ? String(body.email).trim().toLowerCase().slice(0, 254) : '',
        forma_pagamento: body.forma_pagamento ? String(body.forma_pagamento) : '',
        data_vencimento: body.data_vencimento ? String(body.data_vencimento) : '',
        status_pagamento: body.status_pagamento ? String(body.status_pagamento) : '',
        valor_fatura: Number(body.valor_fatura)
      }, body.execution_id || null);
      sendJson(response, result.claimed ? 200 : 409, result);
      return;
    }

    const claimMatch = url.pathname.match(/^\/v1\/claims\/([^/]+)$/);
    if (request.method === 'POST' && claimMatch) {
      const body = await readJson(request);
      const idFatura = decodeURIComponent(claimMatch[1]);
      const executionId = String(body.execution_id || '').trim();
      if (!executionId) {
        sendJson(response, 400, { error: 'execution_id_required' });
        return;
      }
      const result = store.claim(idFatura, executionId, Number(body.lease_minutes || 60));
      sendJson(response, result.claimed ? 200 : 409, result);
      return;
    }

    const sentMatch = url.pathname.match(/^\/v1\/claims\/([^/]+)\/sent$/);
    if (request.method === 'POST' && sentMatch) {
      const body = await readJson(request);
      const result = store.markSent(
        decodeURIComponent(sentMatch[1]),
        String(body.execution_id || '')
      );
      sendJson(response, result.ok ? 200 : 409, result);
      return;
    }

    const failedMatch = url.pathname.match(/^\/v1\/claims\/([^/]+)\/failed$/);
    if (request.method === 'POST' && failedMatch) {
      const body = await readJson(request);
      const result = store.markFailed(
        decodeURIComponent(failedMatch[1]),
        String(body.execution_id || ''),
        String(body.error_code || 'gmail_failed').slice(0, 100)
      );
      sendJson(response, result.ok ? 200 : 409, result);
      return;
    }

    if (request.method === 'POST' && url.pathname === '/v1/reconcile') {
      const body = await readJson(request);
      const result = store.reconcile(body.now_iso);
      sendJson(response, 200, result);
      return;
    }

    const invoiceMatch = url.pathname.match(/^\/v1\/invoices\/([^/]+)$/);
    if (request.method === 'GET' && invoiceMatch) {
      const invoice = store.get(decodeURIComponent(invoiceMatch[1]));
      if (!invoice) {
        sendJson(response, 404, { error: 'not_found' });
        return;
      }
      sendJson(response, 200, invoice);
      return;
    }

    sendJson(response, 404, { error: 'not_found' });
  } catch (error) {
    sendJson(response, 500, {
      error: error.message === 'invalid_json' || error.message === 'request_too_large'
        ? error.message
        : 'internal_error'
    });
  }
});

server.on('close', () => store.close());

server.listen(port, host, () => {
  console.log(`collection backend listening on http://${host}:${port}`);
});
