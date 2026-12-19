-- 支持简历目标页数控制（NULL=自适应，1/2/3/...=目标 A4 页数）
ALTER TABLE resume ADD COLUMN target_pages INTEGER;
