CREATE TABLE IF NOT EXISTS ww_accounts (
  username_key TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  country_code TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);
