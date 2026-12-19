-- 0024_perf_indexes.sql
-- 补充高频查询复合索引，消除全表扫描
CREATE INDEX IF NOT EXISTS idx_extra_share ON resume_extra(field_key, value_md, resume_id);
CREATE INDEX IF NOT EXISTS idx_version_resume_time ON resume_version(resume_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_pub_time ON posts(deleted, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_progress_events_pid ON job_progress_events(progress_id, time DESC);
