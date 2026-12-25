'use strict';

const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

class CollectionStore {
  constructor(databasePath = ':memory:', schemaPath) {
    this.db = new DatabaseSync(databasePath);
    this.db.exec('PRAGMA journal_mode = WAL');
    this.db.exec('PRAGMA foreign_keys = ON');
    this.db.exec('PRAGMA busy_timeout = 5000');
    const resolvedSchema = schemaPath || path.join(__dirname, 'schema.sql');
    this.db.exec(fs.readFileSync(resolvedSchema, 'utf8'));
  }

  close() {
    this.db.close();
  }

  upsertInvoice(invoice, executionId = null) {
    const now = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const existing = this.db.prepare(
        'SELECT id_fatura, status_cobranca FROM invoices WHERE id_fatura = ?'
      ).get(invoice.id_fatura);
      if (existing && existing.status_cobranca === 'enviado') {
        this.db.exec('COMMIT');
        return { claimed: false, reason: 'already_sent', invoice: existing };
      }

      this.db.prepare(`
        INSERT INTO invoices (
          id_fatura, nome, email, forma_pagamento, data_vencimento,
          status_pagamento, valor_fatura, status_cobranca,
          tentativas_envio, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pendente', 0, ?, ?)
        ON CONFLICT(id_fatura) DO UPDATE SET
          nome = excluded.nome,
          email = excluded.email,
          forma_pagamento = excluded.forma_pagamento,
          data_vencimento = excluded.data_vencimento,
          status_pagamento = excluded.status_pagamento,
          valor_fatura = excluded.valor_fatura,
          updated_at = excluded.updated_at
      `).run(
        invoice.id_fatura,
        invoice.nome,
        invoice.email,
        invoice.forma_pagamento,
        invoice.data_vencimento,
        invoice.status_pagamento,
        invoice.valor_fatura,
        now,
        now
      );
      this.db.prepare(`
        INSERT INTO invoice_events(id_fatura, execution_id, event_type, detail, created_at)
        VALUES (?, ?, 'upsert', 'invoice synchronized', ?)
      `).run(invoice.id_fatura, executionId, now);
      this.db.exec('COMMIT');
      return { claimed: true, reason: 'synchronized', invoice };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  claim(idFatura, executionId, leaseMinutes = 60) {
    const now = new Date();
    const expires = new Date(now.getTime() + leaseMinutes * 60000).toISOString();
    const nowIso = now.toISOString();

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const invoice = this.db.prepare(`
        SELECT * FROM invoices WHERE id_fatura = ?
      `).get(idFatura);

      if (!invoice) {
        this.db.exec('COMMIT');
        return { claimed: false, reason: 'not_found' };
      }
      if (invoice.status_cobranca === 'enviado') {
        this.db.exec('COMMIT');
        return { claimed: false, reason: 'already_sent' };
      }
      if (invoice.status_cobranca === 'falha_envio') {
        this.db.exec('COMMIT');
        return { claimed: false, reason: 'reconciliation_required' };
      }
      if (invoice.status_cobranca === 'processando') {
        const expired = !invoice.lease_expires_at ||
          new Date(invoice.lease_expires_at).getTime() <= now.getTime();
        if (!expired) {
          this.db.exec('COMMIT');
          return { claimed: false, reason: 'lease_active', owner: invoice.lease_owner };
        }
        if (invoice.lease_owner === executionId) {
          this.db.exec('COMMIT');
          return { claimed: true, reason: 'lease_renewed', leaseOwner: executionId };
        }
      }

      const attempts = Number(invoice.tentativas_envio || 0) + 1;
      if (attempts > 10) {
        this.db.prepare(`
          UPDATE invoices SET status_cobranca = 'falha_envio',
            last_error = 'attempt_limit', updated_at = ?
          WHERE id_fatura = ?
        `).run(nowIso, idFatura);
        this.db.exec('COMMIT');
        return { claimed: false, reason: 'attempt_limit' };
      }

      this.db.prepare(`
        UPDATE invoices SET
          status_cobranca = 'processando',
          lease_owner = ?,
          lease_expires_at = ?,
          tentativas_envio = ?,
          last_attempt_at = ?,
          last_error = NULL,
          updated_at = ?
        WHERE id_fatura = ?
      `).run(executionId, expires, attempts, nowIso, nowIso, idFatura);

      this.db.prepare(`
        INSERT INTO invoice_events(id_fatura, execution_id, event_type, detail, created_at)
        VALUES (?, ?, 'claimed', 'invoice lease acquired', ?)
      `).run(idFatura, executionId, nowIso);

      this.db.exec('COMMIT');
      return { claimed: true, reason: 'claimed', leaseOwner: executionId, expiresAt: expires };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  markSent(idFatura, executionId) {
    const now = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const invoice = this.db.prepare(
        'SELECT * FROM invoices WHERE id_fatura = ?'
      ).get(idFatura);
      if (!invoice) {
        this.db.exec('COMMIT');
        return { ok: false, reason: 'not_found' };
      }
      if (invoice.status_cobranca === 'enviado') {
        this.db.exec('COMMIT');
        return { ok: true, reason: 'already_confirmed' };
      }
      if (invoice.status_cobranca !== 'processando' || invoice.lease_owner !== executionId) {
        this.db.exec('COMMIT');
        return { ok: false, reason: 'lease_mismatch' };
      }

      this.db.prepare(`
        UPDATE invoices SET status_cobranca = 'enviado',
          lease_owner = NULL, lease_expires_at = NULL,
          sent_at = ?, last_error = NULL, updated_at = ?
        WHERE id_fatura = ?
      `).run(now, now, idFatura);
      this.db.prepare(`
        INSERT INTO invoice_events(id_fatura, execution_id, event_type, detail, created_at)
        VALUES (?, ?, 'sent', 'gmail delivery accepted', ?)
      `).run(idFatura, executionId, now);
      this.db.exec('COMMIT');
      return { ok: true, reason: 'confirmed' };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  markFailed(idFatura, executionId, errorCode = 'gmail_failed') {
    const now = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const invoice = this.db.prepare(
        'SELECT * FROM invoices WHERE id_fatura = ?'
      ).get(idFatura);
      if (!invoice) {
        this.db.exec('COMMIT');
        return { ok: false, reason: 'not_found' };
      }
      if (invoice.lease_owner !== executionId) {
        this.db.exec('COMMIT');
        return { ok: false, reason: 'lease_mismatch' };
      }

      this.db.prepare(`
        UPDATE invoices SET status_cobranca = 'falha_envio',
          lease_owner = NULL, lease_expires_at = NULL,
          last_error = ?, updated_at = ?
        WHERE id_fatura = ?
      `).run(errorCode, now, idFatura);
      this.db.prepare(`
        INSERT INTO invoice_events(id_fatura, execution_id, event_type, detail, created_at)
        VALUES (?, ?, 'failed', ?, ?)
      `).run(idFatura, executionId, errorCode, now);
      this.db.exec('COMMIT');
      return { ok: true, reason: 'failed' };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  reconcile(nowIso = new Date().toISOString()) {
    const now = new Date(nowIso).getTime();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const rows = this.db.prepare(`
        SELECT id_fatura FROM invoices
        WHERE status_cobranca = 'processando'
          AND (lease_expires_at IS NULL OR lease_expires_at <= ?)
      `).all(nowIso);
      for (const row of rows) {
        this.db.prepare(`
          UPDATE invoices SET status_cobranca = 'falha_envio',
            lease_owner = NULL, lease_expires_at = NULL,
            last_error = 'lease_expired_reconciliation', updated_at = ?
          WHERE id_fatura = ?
        `).run(nowIso, row.id_fatura);
        this.db.prepare(`
          INSERT INTO invoice_events(id_fatura, execution_id, event_type, detail, created_at)
          VALUES (?, NULL, 'reconciled', 'expired lease returned to reconciliation', ?)
        `).run(row.id_fatura, nowIso);
      }
      this.db.exec('COMMIT');
      return { reconciled: rows.length };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  get(idFatura) {
    return this.db.prepare('SELECT * FROM invoices WHERE id_fatura = ?').get(idFatura) || null;
  }

  events(idFatura) {
    return this.db.prepare(`
      SELECT event_id, id_fatura, execution_id, event_type, detail, created_at
      FROM invoice_events
      WHERE id_fatura = ?
      ORDER BY event_id DESC
    `).all(idFatura);
  }
}

module.exports = { CollectionStore };
