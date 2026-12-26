CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  room INTEGER NOT NULL,
  language TEXT NOT NULL,
  controls TEXT NOT NULL,
  message TEXT NOT NULL,
  site TEXT NOT NULL,
  context TEXT
);
CREATE INDEX IF NOT EXISTS reports_time ON reports(created_at);
