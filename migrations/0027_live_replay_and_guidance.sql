-- 0027: Agent 实时协作导演台（每步前后完整状态快照、单步精准撤回标记、画布框选交互指导表）

ALTER TABLE resume_activity ADD COLUMN before_state_json TEXT NOT NULL DEFAULT '';
ALTER TABLE resume_activity ADD COLUMN after_state_json TEXT NOT NULL DEFAULT '';
ALTER TABLE resume_activity ADD COLUMN reverted_at INTEGER;
ALTER TABLE resume_activity ADD COLUMN reverted_by_activity_id INTEGER;

CREATE TABLE IF NOT EXISTS resume_live_guidance (
  id TEXT PRIMARY KEY,
  resume_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'region',
  rect_json TEXT NOT NULL DEFAULT '',
  line_start INTEGER,
  line_end INTEGER,
  section_title TEXT NOT NULL DEFAULT '',
  excerpt TEXT NOT NULL DEFAULT '',
  css_hint TEXT NOT NULL DEFAULT '',
  image_data_url TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  resolution_note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  resolved_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_resume_live_guidance_resume
  ON resume_live_guidance(resume_id, status, created_at DESC);
