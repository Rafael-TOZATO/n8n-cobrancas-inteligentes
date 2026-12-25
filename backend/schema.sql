PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS invoices (
  id_fatura TEXT PRIMARY KEY,
  nome TEXT,
  email TEXT,
  forma_pagamento TEXT,
  data_vencimento TEXT,
  status_pagamento TEXT,
  valor_fatura REAL,
  status_cobranca TEXT NOT NULL DEFAULT 'pendente'
    CHECK(status_cobranca IN ('pendente','processando','enviado','falha_envio')),
  lease_owner TEXT,
  lease_expires_at TEXT,
  tentativas_envio INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TEXT,
  sent_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_invoices_status
  ON invoices(status_cobranca);

CREATE INDEX IF NOT EXISTS idx_invoices_lease
  ON invoices(lease_expires_at);

CREATE TABLE IF NOT EXISTS invoice_events (
  event_id INTEGER PRIMARY KEY AUTOINCREMENT,
  id_fatura TEXT NOT NULL,
  execution_id TEXT,
  event_type TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY(id_fatura) REFERENCES invoices(id_fatura)
);

CREATE INDEX IF NOT EXISTS idx_invoice_events_invoice
  ON invoice_events(id_fatura, created_at);
