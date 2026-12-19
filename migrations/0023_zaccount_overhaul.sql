-- 0023_zaccount_overhaul.sql
-- 全面切换至 Z Account (sub TEXT)，新建干净业务表并清理全部废弃 v1 表

-- 1. 用户应用扩展态（仅存 cvkit AI 次数与 MCP 兜底缓存，不存密码/RBAC/真实会员账本）
CREATE TABLE IF NOT EXISTS user_state (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  ai_credits INTEGER NOT NULL DEFAULT 10,
  cached_tier TEXT NOT NULL DEFAULT 'free',
  cached_tier_expires_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 2. 个人长期 MCP API Token（cvk_*，存 SHA-256 哈希）
CREATE TABLE IF NOT EXISTS mcp_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  token_prefix TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  last_used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_mcp_tokens_user ON mcp_tokens(user_id, created_at DESC);

-- 3. 每日签到（免费用户 +3 AI 次数）
CREATE TABLE IF NOT EXISTS user_checkins (
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);

-- 4. 模板收藏
CREATE TABLE IF NOT EXISTS user_favorites (
  user_id TEXT NOT NULL,
  tpl_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, tpl_id)
);

-- 5. 投递进度看板（主表 + 状态流事件）
CREATE TABLE IF NOT EXISTS job_progress (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  post TEXT NOT NULL DEFAULT '',
  work_location TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '已投递',
  channel TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  mark TEXT NOT NULL DEFAULT '',
  resume_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_job_progress_user ON job_progress(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS job_progress_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  progress_id TEXT NOT NULL REFERENCES job_progress(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  time INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_job_progress_events_pid ON job_progress_events(progress_id);

-- 6. 社区评论、点赞与面经（均以 Z Account sub TEXT 为 user_id）
CREATE TABLE IF NOT EXISTS post_comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_post_comments_post ON post_comments(post_id, created_at);

CREATE TABLE IF NOT EXISTS post_reactions (
  user_id TEXT NOT NULL,
  post_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'like',
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, post_id, kind)
);
CREATE INDEX IF NOT EXISTS idx_post_reactions_post ON post_reactions(post_id, kind);

CREATE TABLE IF NOT EXISTS mianjing_entries (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  company_name TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL DEFAULT '',
  batch TEXT NOT NULL DEFAULT '',
  round TEXT NOT NULL DEFAULT '',
  result TEXT NOT NULL DEFAULT '',
  school TEXT NOT NULL DEFAULT '',
  major TEXT NOT NULL DEFAULT '',
  anonymous INTEGER NOT NULL DEFAULT 1,
  content_md TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_mianjing_entries_time ON mianjing_entries(created_at DESC);

-- 7. 清理历史废弃 v1 旧表（保留核心 6 表、resume_version、posts、ops_events）
DROP TABLE IF EXISTS progress_events;
DROP TABLE IF EXISTS progress;
DROP TABLE IF EXISTS checkins;
DROP TABLE IF EXISTS tpl_favorites;
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS reactions;
DROP TABLE IF EXISTS mianjing_submissions;
DROP TABLE IF EXISTS invites;
DROP TABLE IF EXISTS redeem_codes;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS resume_versions;
DROP TABLE IF EXISTS resumes;
DROP TABLE IF EXISTS shares;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS feedbacks;
DROP TABLE IF EXISTS mj_dict;
DROP TABLE IF EXISTS template_hidden;
DROP TABLE IF EXISTS ad_spaces;
DROP TABLE IF EXISTS ads;
DROP TABLE IF EXISTS export_events;
DROP TABLE IF EXISTS proofread_events;
DROP TABLE IF EXISTS admin_seasons;
DROP TABLE IF EXISTS topics;
DROP TABLE IF EXISTS users;
