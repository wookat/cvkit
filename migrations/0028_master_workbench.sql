-- 0028: 大简历母库工作台（默认模板、个人名片头、默认版面参数、经历时间段/通用标记、分支角色、简历血缘来源与人生修改时间线）

ALTER TABLE master_resume ADD COLUMN default_template_id TEXT NOT NULL DEFAULT 'plain';
ALTER TABLE master_resume ADD COLUMN header_md TEXT NOT NULL DEFAULT '';
ALTER TABLE master_resume ADD COLUMN default_paper_opts_json TEXT NOT NULL DEFAULT '{}';

ALTER TABLE resume_item ADD COLUMN period TEXT NOT NULL DEFAULT '';
ALTER TABLE resume_item ADD COLUMN unified INTEGER NOT NULL DEFAULT 0;

ALTER TABLE item_variant ADD COLUMN kind TEXT NOT NULL DEFAULT 'branch';
ALTER TABLE item_variant ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;

UPDATE item_variant
SET updated_at = created_at
WHERE updated_at = 0;

UPDATE item_variant
SET kind = 'origin'
WHERE id IN (
  SELECT v.id
  FROM item_variant v
  WHERE v.rowid = (
    SELECT MIN(v2.rowid) FROM item_variant v2 WHERE v2.item_id = v.item_id
  )
);

ALTER TABLE resume ADD COLUMN origin_kind TEXT NOT NULL DEFAULT 'standalone';

UPDATE resume
SET origin_kind = 'master_derived'
WHERE master_id IS NOT NULL
  AND (
    target_jd != ''
    OR EXISTS (SELECT 1 FROM resume_selection rs WHERE rs.resume_id = resume.id)
  );

CREATE TABLE IF NOT EXISTS master_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  master_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'user',
  action TEXT NOT NULL,
  target_item_id TEXT,
  target_variant_id TEXT,
  target_resume_id TEXT,
  summary TEXT NOT NULL DEFAULT '',
  detail_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_master_activity_master
  ON master_activity(master_id, created_at DESC);
