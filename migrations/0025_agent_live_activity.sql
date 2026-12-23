-- Agent-Native 实时活动流表：记录 Agent 与用户的每步结构化修改，用于 /live/:id 实时观摩与编辑器热同步
CREATE TABLE IF NOT EXISTS resume_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resume_id TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'agent',
  action TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  changed_lines_json TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_resume_activity_rid ON resume_activity (resume_id, id DESC);
