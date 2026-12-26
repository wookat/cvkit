-- 0031: 社区与简历经验体系重构（彻底归档旧站迁移帖子、扩展 posts/mianjing_entries、新增举报表与 3 篇 cvkit 原生冷启动帖）

-- 1. 扩展 posts 表
ALTER TABLE posts ADD COLUMN user_id TEXT NOT NULL DEFAULT '';
ALTER TABLE posts ADD COLUMN post_type TEXT NOT NULL DEFAULT 'experience';
ALTER TABLE posts ADD COLUMN track TEXT NOT NULL DEFAULT '';
ALTER TABLE posts ADD COLUMN resume_id TEXT;
ALTER TABLE posts ADD COLUMN template_id TEXT;
ALTER TABLE posts ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_posts_list ON posts (deleted, status, pinned DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_user ON posts (user_id, created_at DESC);

-- 2. 扩展 mianjing_entries 表
ALTER TABLE mianjing_entries ADD COLUMN track TEXT NOT NULL DEFAULT 'tech';
ALTER TABLE mianjing_entries ADD COLUMN role_name TEXT NOT NULL DEFAULT '';
ALTER TABLE mianjing_entries ADD COLUMN resume_claim TEXT NOT NULL DEFAULT '';
ALTER TABLE mianjing_entries ADD COLUMN status TEXT NOT NULL DEFAULT 'published';
ALTER TABLE mianjing_entries ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_mianjing_list ON mianjing_entries (deleted, status, created_at DESC);

-- 3. 新增社区内容举报表
CREATE TABLE IF NOT EXISTS content_reports (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reporter_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON content_reports (status, created_at DESC);

-- 4. 彻底归档全部 0031 之前从旧站迁移的历史帖子（幂等；不触碰任何用户 resume/master 数据）
UPDATE posts SET deleted = 1, status = 'archived' WHERE user_id = '';

-- 5. 插入 3 篇 100% cvkit 原生高质量冷启动帖（INSERT OR IGNORE 幂等）
INSERT OR IGNORE INTO posts (
  _id, user_id, title, cover, post_type, track, category, tags, summary, content_md,
  author, resume_id, template_id, status, deleted, pinned, view_count, publish_time, created_at, updated_at
) VALUES (
  'cvkit_welcome_2026',
  'system_cvkit',
  '欢迎来到全新的 cvkit 简历实战社区：经验宝典、求诊互评与面经反哺指南',
  '',
  'discussion',
  '',
  '社区公告',
  '公告,社区指南,大简历母库',
  '全新改版的 cvkit 社区包含 6 大赛道 × 13 篇简历经验宝典、可挂载公开简历的实战广场、支持全文阅读与经历反哺的面经库，以及公开作品广场。',
  '## 欢迎来到 cvkit 原生简历实战社区

我们将原先零散的文章区彻底重构为面向真实求职闭环的 4 大频道：

1. **简历经验宝典**：覆盖「校招实习 / 技术数据产品 / 体制医疗 / 考研保研申博 / 运营转行高管 / 海外求职」6 大赛道、13 篇深度专题，每篇内置 HR 6 秒初筛清单、必含与避坑对照、红绿改前改后公式与 200 套官方旗舰模板直达。
2. **实战广场**：支持发帖分享改写复盘、发「简历求诊」并一键挂载你已开启公开分享的 cvkit 简历或选用模板，方便同行精准点评。
3. **面经反哺**：点击任意面经即可阅读完整 Markdown 复盘，高亮标注「被面试官深挖的简历原句」，一键跳转大简历母库补强表达分支。
4. **作品广场**：聚合用户公开分享的真实简历案例与社区原创模板皮肤，点开即可零门槛套用。

### 社区公约
- 允许附上你的 **GitHub、作品集、Notion 或 arXiv 论文链接**，便于大家针对性给出简历修改意见；
- 严禁发布笔试/面试代考作弊、付费代写引流或站外垃圾广告；
- 发布「简历求诊」前，建议先在编辑器内将真实手机号、身份证号等敏感隐私脱敏后再开启公开分享。

欢迎在评论区留下你正在准备的目标岗位或对社区的新需求！',
  'cvkit 编辑部',
  NULL,
  'fg_26_cn_tech_senior',
  'published',
  0,
  1,
  0,
  1766714400000,
  1766714400000,
  1766714400000
);

INSERT OR IGNORE INTO posts (
  _id, user_id, title, cover, post_type, track, category, tags, summary, content_md,
  author, resume_id, template_id, status, deleted, pinned, view_count, publish_time, created_at, updated_at
) VALUES (
  'cvkit_rewrite_showcase_2026',
  'system_cvkit',
  '【改写复盘】从「负责页面开发」到拿到 5 个大厂一面：3 步用大简历母库重构技术项目',
  '',
  'rewrite',
  'tech',
  '改写复盘',
  '改写复盘,STAR公式,前端,后端',
  '很多同学项目并不差，但写出来像岗位说明书。本文用 3 组真实前后端/数据项目的改前改后对比，演示如何把普通经历改造成面试官愿意深挖的量化战绩。',
  '## 为什么你的项目经历看起来像「增删改查」？

大多数简历过不了初筛，不是因为你没干活，而是你把**动作**写成了**职责清单**，丢掉了**系统规模、技术取舍与量化收益**。

### 案例一：Web 前端性能优化
- **改前**：负责公司数据看板前端开发，使用 React 实现表格和图表展示，优化了加载速度。
- **改后**：主导 B 端 BI 看板渲染重构（日活 2 万）：针对 10 万行表格拖动掉帧问题，引入虚拟滚动 + Web Worker 离线排序 + 路由分包，首屏渲染 `4.2s → 0.6s`，滚动稳定 `60fps`，Lighthouse 性能分 `62 → 94`。

### 案例二：Java 后端高并发链路
- **改前**：负责电商订单模块开发，使用 Redis 缓存提高接口查询效率。
- **改后**：负责核心下单与支付回调链路（大促峰值 `8k QPS`）：设计「本地 Caffeine + Redis + 布隆过滤器」三级防穿透缓存，并引入本地消息表保障最终一致，商品查询承载由 `1.2k → 9k QPS`，订单状态异常率由 `0.3%` 降至 `0.02%`。

### 推荐在 cvkit 中的实操流
1. 先把所有原始项目口语化丢进 **大简历母库**，AI 自动拆解并同时保留「原始备忘」与「专业 STAR 分支」；
2. 针对不同公司 JD（例如偏工程化 vs 偏业务架构），一键派生不同侧重分支；
3. 套用单栏 ATS 友好旗舰模板（如下方关联的资深研发模板）实时控页导出真文本 PDF。',
  'cvkit 编辑部',
  NULL,
  'fg_47_cn_frontend_senior',
  'published',
  0,
  0,
  0,
  1766710800000,
  1766710800000,
  1766710800000
);

INSERT OR IGNORE INTO posts (
  _id, user_id, title, cover, post_type, track, category, tags, summary, content_md,
  author, resume_id, template_id, status, deleted, pinned, view_count, publish_time, created_at, updated_at
) VALUES (
  'cvkit_critique_demo_2026',
  'system_cvkit',
  '【求诊示范】2026 届零实习校招简历怎么发求诊帖，最容易收到高质量修改建议？',
  '',
  'critique',
  'campus',
  '简历求诊',
  '校招,实习,简历求诊,模板示范',
  '发简历求诊帖时，给足「目标岗位 + 当前投递卡点 + 脱敏公开简历链接」三要素，别人 30 秒就能指出关键提分点。',
  '## 高效「简历求诊帖」标准提问模板

如果你想请社区里的 HR、前辈或同行帮你看简历，直接照着下面 4 行结构发帖，回复质量会高很多：

1. **目标岗位与批次**：例如「2026 届秋招 / 暑期实习 · 互联网产品经理 / 后端开发」；
2. **当前卡点**：例如「海投 30 家简历挂 24 家，不知道是项目深度不够还是关键词偏题」；
3. **重点想被诊断的板块**：例如「零实习，用课程设计和校园活动凑的两段项目写得够不够有职场感？」；
4. **挂载脱敏公开简历**：发帖弹窗内可直接勾选你已开启公开分享的 cvkit 简历（记得先隐藏真实手机号与照片）。

### 零实习校招自查 3 条底线
- 头部明确写出**毕业年月**与**到岗/实习时长**；
- 删掉大段「自我评价」空话，严格压在 **1 页 A4**；
- 把「课程大作业」改写成「独立研发/主导分析的真实系统与验证结果」。

点击下方关联的「清朗校招秋招通用 Pro」模板即可直接参考标准 1 页校招骨架。',
  'cvkit 编辑部',
  NULL,
  'fg_25_cn_campus_pro',
  'published',
  0,
  0,
  0,
  1766707200000,
  1766707200000,
  1766707200000
);
