-- 创作者自定义模板投稿与审核上架表
CREATE TABLE IF NOT EXISTS community_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  base_template_id TEXT NOT NULL DEFAULT '22',
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '通用',
  tags_json TEXT NOT NULL DEFAULT '[]',
  lang TEXT NOT NULL DEFAULT 'zh',
  paper_size TEXT NOT NULL DEFAULT 'a4',
  primary_color TEXT NOT NULL DEFAULT '#0072E5',
  custom_css TEXT NOT NULL DEFAULT '',
  sample_md TEXT NOT NULL DEFAULT '',
  paper_opts_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending',
  review_note TEXT NOT NULL DEFAULT '',
  uses_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_community_templates_status_updated
  ON community_templates(status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_templates_author
  ON community_templates(author_id, created_at DESC);
