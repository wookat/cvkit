-- 0024_perf_indexes.sql
-- 补充高频查询复合索引，消除全表扫描（不与 0019 idx_rv_resume 或 0023 idx_progress_events_pid 冲突）
CREATE INDEX IF NOT EXISTS idx_extra_share ON resume_extra(field_key, value_md, resume_id);
CREATE INDEX IF NOT EXISTS idx_posts_pub_time ON posts(deleted, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_progress_events_pid_time ON job_progress_events(progress_id, time DESC);
