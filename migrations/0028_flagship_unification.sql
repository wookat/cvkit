-- 全量旗舰统一架构迁移（200 套纯 fg_* 旗舰 + 官方模板使用/收藏/近 7 天热度统计 + 社区模板多地区/场景/风格扩展 + 彻底清旧）

-- 1. 官方模板累计使用与收藏统计表
CREATE TABLE IF NOT EXISTS template_stats (
  template_id TEXT PRIMARY KEY,
  uses_count INTEGER NOT NULL DEFAULT 0,
  fav_count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0
);

-- 2. 官方模板按天使用聚合表（支撑近 7 天「最热门」热度计算，避免流水表膨胀）
CREATE TABLE IF NOT EXISTS template_daily_stats (
  template_id TEXT NOT NULL,
  day TEXT NOT NULL,
  uses INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (template_id, day)
);

CREATE INDEX IF NOT EXISTS idx_template_daily_stats_day
  ON template_daily_stats(day, template_id);

-- 3. 社区原创模板表扩展（未来多国地区与正交分类支撑，移除 bilingual）
ALTER TABLE community_templates ADD COLUMN region TEXT NOT NULL DEFAULT 'cn';
ALTER TABLE community_templates ADD COLUMN scenario_group TEXT NOT NULL DEFAULT '';
ALTER TABLE community_templates ADD COLUMN style TEXT NOT NULL DEFAULT '';

UPDATE community_templates
SET lang = 'zh'
WHERE lang NOT IN ('zh', 'en', 'ja', 'ko', 'de', 'fr');

-- 4. 开发环境遗留旧模板 ID 一刀切清理（归口至默认旗舰 fg_26_cn_tech_senior）
UPDATE resume
SET template_id = 'fg_26_cn_tech_senior'
WHERE template_id NOT LIKE 'fg\_%' ESCAPE '\' OR template_id = 'fg_35_cn_bilingual_pro';

UPDATE community_templates
SET base_template_id = 'fg_26_cn_tech_senior'
WHERE base_template_id NOT LIKE 'fg\_%' ESCAPE '\' OR base_template_id = 'fg_35_cn_bilingual_pro';

DELETE FROM user_favorites
WHERE tpl_id NOT LIKE 'fg\_%' ESCAPE '\' OR tpl_id = 'fg_35_cn_bilingual_pro';
