-- Cumulative milestones. The date is the first occurrence in Dubai, not a last-seen date.
CREATE TABLE IF NOT EXISTS milestones (
  day TEXT NOT NULL, source TEXT NOT NULL, project TEXT NOT NULL, action TEXT NOT NULL,
  per_link INTEGER NOT NULL, per_source INTEGER NOT NULL, overall INTEGER NOT NULL,
  PRIMARY KEY(day, source, project, action)
) WITHOUT ROWID;
