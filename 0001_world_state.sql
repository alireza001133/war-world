CREATE TABLE IF NOT EXISTS world_state (
  world_id TEXT PRIMARY KEY NOT NULL,
  state_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
