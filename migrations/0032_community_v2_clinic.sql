-- 0032: 社区 v2 重构（画布 PR 诊所快照 + 同行红笔图钉 + 站内通知中心 + 多语种过滤 + 首批 12 条真面经与 3 份脱敏示范快照）

-- 1. 扩展 posts 与 mianjing_entries 支持语种分流、脱敏快照关联与投递反哺
ALTER TABLE posts ADD COLUMN lang TEXT NOT NULL DEFAULT 'zh';
ALTER TABLE posts ADD COLUMN snapshot_id TEXT;
ALTER TABLE posts ADD COLUMN critique_meta_json TEXT NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_posts_lang_list ON posts (deleted, status, lang, pinned DESC, created_at DESC);

ALTER TABLE mianjing_entries ADD COLUMN lang TEXT NOT NULL DEFAULT 'zh';
ALTER TABLE mianjing_entries ADD COLUMN progress_id TEXT;
ALTER TABLE mianjing_entries ADD COLUMN resume_id TEXT;

CREATE INDEX IF NOT EXISTS idx_mianjing_lang_list ON mianjing_entries (deleted, status, lang, created_at DESC);

-- 2. 独立仿真脱敏快照表（绝不污染原简历，支持 unlisted 私人协作外链与 public 诊所广场）
CREATE TABLE IF NOT EXISTS resume_public_snapshots (
  id TEXT PRIMARY KEY,
  resume_id TEXT,
  user_id TEXT NOT NULL,
  template_id TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'zh',
  track TEXT NOT NULL DEFAULT 'tech',
  content_md TEXT NOT NULL,
  paper_opts_json TEXT NOT NULL DEFAULT '{}',
  anonymize_mode TEXT NOT NULL DEFAULT 'standard',
  visibility TEXT NOT NULL DEFAULT 'unlisted',
  cover_url TEXT NOT NULL DEFAULT '',
  ats_summary_json TEXT NOT NULL DEFAULT '{}',
  critique_meta_json TEXT NOT NULL DEFAULT '{}',
  expires_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_snapshots_user ON resume_public_snapshots (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_snapshots_public ON resume_public_snapshots (visibility, lang, track, created_at DESC);

-- 3. 画布同行红笔 PR 图钉表（严禁外部 MCP 写入，仅作者 Accept 后同步至 resume_live_guidance 并结算月上限激励）
CREATE TABLE IF NOT EXISTS snapshot_review_pins (
  id TEXT PRIMARY KEY,
  snapshot_id TEXT NOT NULL,
  post_id TEXT,
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT '',
  author_role TEXT NOT NULL DEFAULT 'peer',
  tag TEXT NOT NULL DEFAULT 'quantify',
  line_start INTEGER,
  line_end INTEGER,
  section_title TEXT NOT NULL DEFAULT '',
  excerpt TEXT NOT NULL DEFAULT '',
  rect_json TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  suggested_md TEXT NOT NULL DEFAULT '',
  upvotes INTEGER NOT NULL DEFAULT 0,
  adopted INTEGER NOT NULL DEFAULT 0,
  adopted_guidance_id TEXT,
  adopted_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_snapshot_pins_list ON snapshot_review_pins (snapshot_id, adopted DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_snapshot_pins_author_adopted ON snapshot_review_pins (author_id, adopted, adopted_at DESC);

-- 4. 重建现代站内通知中心（替代废弃的 0008_notify.sql）
CREATE TABLE IF NOT EXISTS user_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link_url TEXT NOT NULL DEFAULT '',
  read_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON user_notifications (user_id, read_at, created_at DESC);

-- 5. 品牌统一：清理 0031 冷启动帖中残留的旧名 cvkit 与过期 200 套数字
UPDATE posts
SET title = REPLACE(REPLACE(title, 'cvkit', '轻记简历 · NoteCV'), '200 套', '275 套'),
    summary = REPLACE(REPLACE(summary, 'cvkit', '轻记简历 · NoteCV'), '200 套', '275 套'),
    content_md = REPLACE(REPLACE(content_md, 'cvkit', '轻记简历 · NoteCV'), '200 套', '275 套'),
    author = CASE WHEN author = 'cvkit 编辑部' THEN '轻记简历编辑部' ELSE author END
WHERE _id IN ('cvkit_welcome_2026', 'cvkit_critique_demo_2026', 'cvkit_rewrite_demo_2026');

-- 6. 种下 3 份真实可交互脱敏诊所快照（2 中文 + 1 英文）与示范红笔 PR 图钉
INSERT OR IGNORE INTO resume_public_snapshots (
  id, resume_id, user_id, template_id, title, lang, track, content_md, paper_opts_json,
  anonymize_mode, visibility, cover_url, ats_summary_json, critique_meta_json, expires_at, created_at
) VALUES
(
  'snap_demo_cn_zero_intern',
  NULL,
  'system_notecv',
  'fg_136_cn_intern_zero_exp',
  '2026 届普通一本后端零实习求诊快照（已脱敏）',
  'zh',
  'campus',
  '::: header
# 林知夏
**求职意向：Java / Go 后端开发实习生（2026 届 · 可实习 4 个月，每周 5 天）**
:location: 杭州 · :phone: 138-****-0000 · :email: candidate@notecv.example · :github: [github.com/candidate](https://github.com/candidate)
:::

## 教育背景
{68L 32R} **某省属一本大学** · 软件工程（本科） || 2022.09 – 2026.06
- GPA **3.4 / 4.0**（专业前 25%），核心课程：操作系统、计算机网络、数据库系统原理、数据结构与算法。

## 项目经历
{68L 32R} **校园二手教材与预约交易平台** · 后端核心开发 || 2025.03 – 2025.08
- 使用 Spring Boot + MySQL + Redis 完成了用户登录、商品发布与订单管理功能。
- 使用 Redis 缓存热门教材列表，提升了接口查询速度并减少了数据库压力。
- 负责项目部署上线，服务校内同学日常使用。

{68L 32R} **轻量级分布式任务调度中心** · 课程设计与开源练手 || 2024.10 – 2025.01
- 基于 Go 语言实现了定时任务注册、心跳检测与失败重试机制。
- 编写了单元测试并整理了完整的接口文档。

## 专业技能
- **后端语言：** 熟悉 Java、Go，了解 Spring Boot、MyBatis-Plus、Gin 框架。
- **存储与中间件：** 熟悉 MySQL 索引与事务原理，熟悉 Redis 常见数据结构与缓存一致性方案。',
  '{}',
  'standard',
  'public',
  '',
  '{"score":74,"wordCount":392,"quantifiedBullets":1,"totalBullets":6}',
  '{"targetRole":"后端开发实习生","yoe":"应届/零实习","market":"中国大陆","funnel":"投递 42 份 → 约面 2 家"}',
  NULL,
  1798400000000
),
(
  'snap_demo_cn_backend_3y',
  NULL,
  'system_notecv',
  'fg_26_cn_tech_senior',
  '3 年社招 Go/Java 后端跳槽求诊快照（已脱敏）',
  'zh',
  'tech',
  '::: header
# 陈默
**Go / Java 后端开发工程师（3 年经验 · 高并发交易与风控）**
:location: 上海 · :phone: 139-****-0000 · :email: candidate@notecv.example
:::

## 工作经历
{68L 32R} **[某成长型电商科技公司]** · 后端研发工程师 || 2023.07 – 至今
- 负责订单与库存核心服务迭代，支撑大促峰值 **3,800 QPS**，通过热点 SKU 分段扣减将超卖事故降为 **0**。
- 主导老旧单体向 Go 微服务拆分，重构慢 SQL 与 Redis 旁路缓存，核心下单接口 P99 耗时由 **620ms 降至 95ms**。
- 参与对账系统建设，日均核验 **40 万笔**订单流水。

## 项目经历
{68L 32R} **异步订单补偿与死信回放平台** · 核心开发 || 2024.09 – 2025.06
- 引入 Kafka 延迟队列与幂等状态机，处理三方支付回调超时，人工补单工单下降 **78%**。

## 教育背景
{68L 32R} **某 211 高校** · 计算机科学与技术（本科） || 2019.09 – 2023.06',
  '{}',
  'company_masked',
  'public',
  '',
  '{"score":86,"wordCount":350,"quantifiedBullets":4,"totalBullets":4}',
  '{"targetRole":"高级后端开发工程师","yoe":"3 年","market":"上海/杭州","funnel":"投递 18 份 → 一面 5 家 → 挂二面 2 家"}',
  NULL,
  1798400001000
),
(
  'snap_demo_en_newgrad_swe',
  NULL,
  'system_notecv',
  'fg_267_en_newgrad_swe_us',
  'US New Grad SWE Anonymized Clinic Snapshot',
  'en',
  'global',
  '::: header
# Alex Rivera
New Grad Software Engineer (Class of 2026) · US Work Authorized
Austin, TX | +1 (555) 010-0199 | candidate@notecv.example | [github.com/candidate](https://github.com/candidate)
:::

## Education
{74L 26R} **State University of Texas** — B.S. in Computer Science (GPA: 3.6/4.0) || May 2026

## Experience
{74L 26R} **[Series B FinTech Startup]** — Software Engineering Intern || May 2025 – Aug 2025
- Built internal billing reconciliation endpoints in TypeScript and PostgreSQL used by the finance operations team.
- Worked on improving React dashboard load speed and fixed several state management bugs.
- Collaborated with senior engineers in agile sprints and wrote Jest unit tests.

## Projects
{74L 26R} **Distributed Key-Value Store (Go / Raft)** || Jan 2025 – Apr 2025
- Implemented Raft leader election, log replication, and snapshotting in Go with fault-injection tests.',
  '{}',
  'company_masked',
  'public',
  '',
  '{"score":76,"wordCount":145,"quantifiedBullets":0,"totalBullets":4}',
  '{"targetRole":"New Grad SWE","yoe":"0–1 YoE","market":"US","funnel":"110 apps -> 2 OA -> 0 final"}',
  NULL,
  1798400002000
);

-- 关联示范求诊帖与快照，并补充 1 篇英文诊所冷启动帖
UPDATE posts
SET snapshot_id = 'snap_demo_cn_zero_intern',
    critique_meta_json = '{"targetRole":"后端开发实习生","yoe":"应届/零实习","market":"中国大陆","funnel":"投递 42 份 → 约面 2 家"}'
WHERE _id = 'cvkit_critique_demo_2026';

INSERT OR IGNORE INTO posts (
  _id, user_id, title, post_type, track, lang, category, tags, summary, content_md, author,
  resume_id, snapshot_id, critique_meta_json, template_id, status, deleted, pinned, view_count, publish_time, created_at, updated_at
) VALUES (
  'notecv_en_critique_demo_2026',
  'system_notecv',
  '[0 YoE, New Grad SWE, US] 110 Applications -> 2 OAs: Please Roast My Internship Bullets',
  'critique',
  'global',
  'en',
  'Resume Clinic',
  'New Grad SWE,US Letter,ATS-Strict,XYZ Formula',
  'Anonymized US New Grad SWE resume snapshot looking for concrete line-by-line XYZ bullet rewrites before spring recruiting.',
  'Context: Graduating May 2026, US work authorized, targeting backend/full-stack New Grad SWE roles.\n\nCurrent funnel: **110 applications -> 2 OAs -> 0 interviews**. Looking for blunt feedback on my internship bullets — click any line on the left canvas to drop a red-pen rewrite suggestion!',
  'NoteCV Editorial',
  NULL,
  'snap_demo_en_newgrad_swe',
  '{"targetRole":"New Grad SWE","yoe":"0–1 YoE","market":"US","funnel":"110 apps -> 2 OA -> 0 final"}',
  'fg_267_en_newgrad_swe_us',
  'published',
  0,
  1,
  0,
  1798400002000,
  1798400002000,
  1798400002000
);

-- 种下 3 条高质量示范红笔 PR 图钉
INSERT OR IGNORE INTO snapshot_review_pins (
  id, snapshot_id, post_id, author_id, author_name, author_role, tag, line_start, line_end,
  section_title, excerpt, rect_json, comment, suggested_md, upvotes, adopted, created_at
) VALUES
(
  'pin_demo_cn_1',
  'snap_demo_cn_zero_intern',
  'cvkit_critique_demo_2026',
  'system_mentor_cn',
  '林工 · 大厂后端面试官',
  'verified_mentor',
  'quantify',
  12,
  12,
  '项目经历',
  '使用 Redis 缓存热门教材列表，提升了接口查询速度并减少了数据库压力。',
  '',
  '这句话太虚，面试官看不到你对缓存击穿/一致性的思考，也没有压测基准数据。建议补上真实压测 QPS/延迟变化与防穿透措施。',
  '- 引入 Redis 旁路缓存与布隆过滤器缓存热门教材检索，压测接口 P99 耗时由 185ms 降至 28ms，数据库读 QPS 下降 72%。',
  12,
  0,
  1798400100000
),
(
  'pin_demo_cn_2',
  'snap_demo_cn_zero_intern',
  'cvkit_critique_demo_2026',
  'system_mentor_cn',
  '林工 · 大厂后端面试官',
  'verified_mentor',
  'grill_risk',
  16,
  16,
  '项目经历',
  '基于 Go 语言实现了定时任务注册、心跳检测与失败重试机制。',
  '',
  '写“分布式任务调度”几乎 100% 会被追问“多节点重复触发怎么防止？”，建议直接把选主/分布式锁机制写进简历当锚点。',
  '- 基于 Go + etcd 租约实现多节点任务分片与防重触发机制，单节点故障 3 秒内自动转移，支撑 2,000+ 并发定时任务稳定调度。',
  9,
  0,
  1798400110000
),
(
  'pin_demo_en_1',
  'snap_demo_en_newgrad_swe',
  'notecv_en_critique_demo_2026',
  'system_mentor_en',
  'Staff SWE Reviewer',
  'verified_mentor',
  'weak_verb',
  12,
  12,
  'Experience',
  'Worked on improving React dashboard load speed and fixed several state management bugs.',
  '',
  '"Worked on" and "several bugs" are instant pass signals in US SWE screening. Replace with Google XYZ: measured metric + concrete engineering cause.',
  '- Cut React billing dashboard p95 load latency by 44% (2.1s -> 1.18s) by virtualizing 5,000-row ledger tables and eliminating redundant Redux re-renders.',
  15,
  0,
  1798400120000
);

-- 7. 填平空城：种下 12 条高含金量冷启动面经（8 中文 + 4 英文，全部带真实 resume_claim 与三连追问）
INSERT OR IGNORE INTO mianjing_entries (
  id, user_id, title, track, lang, role_name, resume_claim, company_name, grade, batch, round, result, school, major, anonymous, content_md, status, deleted, created_at
) VALUES
(
  'mj_seed_cn_backend_1', 'system_notecv',
  '字节跳动后端研发一面：顺着简历 Redis 扣库存连环拷打 25 分钟',
  'tech', 'zh', '后端开发工程师',
  '通过热点 SKU 分段扣减与 Redis Lua 脚本将超卖事故降为 0，大促峰值承载 3,800 QPS',
  '字节跳动', '2026届/社招', '秋招/社招', '一面', '通过', '普通一本', '软件工程', 1,
  '### 面试官围绕简历原句的三连追问\n1. **主从切换丢数据怎么办？** Redis Lua 在主节点扣完库存还没同步到从节点就宕机，切主后怎么防超卖？\n2. **分段库存热点倾斜如何解决？** 某分段扣空了但别的分段还有余量，合并扣减怎么做原子性？\n3. **MQ 消费失败如何兜底？** 库存扣了但订单创建失败，超时归还的幂等键怎么设计？\n\n### 简历反哺建议\n不要只写“超卖降为 0”，把 **数据库乐观锁最终兜底 + 异步对账补偿** 的边界一并写清，一面立刻加分。',
  'published', 0, 1798401000000
),
(
  'mj_seed_cn_fe_2', 'system_notecv',
  '美团高级前端二面：深挖首屏 LCP 优化与白屏监控真实归因',
  'tech', 'zh', '高级前端开发工程师',
  '主导核心业务首屏重构，LCP 由 2.8s 降至 1.1s，转化率提升 6.4%',
  '美团', '社招 4 年', '社招', '二面', 'Offer', '211', '计算机科学', 1,
  '### 面试官深挖点\n1. **2.8s 到 1.1s 拆解出哪几块收益？** 资源体积、SSR/骨架屏、图片格式、接口瀑布流各自贡献多少毫秒？\n2. **6.4% 转化率如何排除活动大促干扰？** 有没有做 A/B 分桶与置信度检验？\n3. **弱网与低端机 P90 表现如何？**\n\n### 简历反哺建议\n避免“大杂烩式”报一个总数字，在母库里把拆解后的 3 个子动作与监控口径记牢。',
  'published', 0, 1798401010000
),
(
  'mj_seed_cn_ai_3', 'system_notecv',
  '大厂大模型应用一面：RAG 准确率 92% 被追问评测集构建与幻觉拦截',
  'tech', 'zh', 'AI Agent / 大模型应用工程师',
  '搭建企业级混合检索 RAG 管线，问答准确率由 68% 提升至 92%',
  '头部互联网 AI 团队', '社招 3 年', '社招', '一面', '通过', '双一流', '人工智能', 1,
  '### 高频拷打清单\n1. **92% 准确率的分母是多少？** 黄金评测集（Golden Set）有多少条？谁标注的？有没有防数据泄漏？\n2. **BM25 + 向量召回融合权重怎么定？** Reranker 带来多少首字延迟（TTFT）增量？\n3. **多跳推理与表格跨页切块怎么处理？**\n\n### 简历反哺建议\n在简历中直接注明评测集规模（如 `基于 600 条业务真题盲测`）和延迟代价，能瞬间甩开 90% 的 AI 套话简历。',
  'published', 0, 1798401020000
),
(
  'mj_seed_cn_pm_4', 'system_notecv',
  '腾讯 B 端 SaaS 产品终面：从“留存提升 14%”反推需求优先级取舍',
  'ops-pivot', 'zh', 'B 端产品经理',
  '重构企业工作台审批与权限体系，核心客户续费率提升 14%，实施周期缩短 40%',
  '腾讯', '社招 5 年', '社招', '三面', 'Offer', '普通一本', '信息管理', 1,
  '### 终面总监追问\n1. 当时大客户定制需求与标准产品路线冲突时，你**砍掉了哪个需求**？怎么说服销售总监的？\n2. 实施周期缩短 40%，是靠产品配置化还是靠外包人力？\n3. 如果重做一次权限模型，你觉得最该避开什么坑？\n\n### 简历反哺建议\nB 端产品简历切忌只堆功能清单，必须保留 1 个真实的取舍 Trade-off。',
  'published', 0, 1798401030000
),
(
  'mj_seed_cn_campus_5', 'system_notecv',
  '双非零大厂实习拿到阿里暑期后端 Offer：课程项目如何扛住深挖',
  'campus', 'zh', '后端开发实习生',
  '独立实现基于 Go + Raft 的分布式 KV 存储，支持快照压缩与动态成员变更',
  '阿里云', '2026届', '暑期实习', '二面', 'Offer', '普通一本', '软件工程', 1,
  '### 面试官为什么给过？\n面试官一上来就问“这是不是照着 MIT 6.824 抄的？”，接着让我手画 **日志冲突快速回退** 与 **网络分区脑裂读陈旧数据（ReadIndex）** 的时序图。\n\n### 简历反哺建议\n零实习同学写开源/课程项目，千万别只罗列功能；把自己**亲自踩过并修掉的 2 个 Bug 或压测瓶颈**写进简历，最容易引导面试官进你的主场。',
  'published', 0, 1798401040000
),
(
  'mj_seed_cn_soe_6', 'system_notecv',
  '国家电网 / 央企二级单位面试：党建基层材料与专业稳定性核验',
  'public', 'zh', '电力系统及综合管理岗',
  '担任学院研究生党支部副书记，累计起草总结与调研报告 4.5 万字，获校级优秀党务工作者',
  '国家电网省公司', '2026届', '校招一批', '一面', 'Offer', '211', '电气工程', 1,
  '### 考官核验重点\n1. 核对入党时间、转正时间、第一学历与专业代码是否完全一致；\n2. 追问“你写的调研报告解决了哪个具体基层问题？如果分配到地市基层站点能否长期扎根？”\n\n### 简历反哺建议\n国企央企简历忌讳互联网黑话，政治面貌、入党年月、统招学历与服从调剂意愿必须首屏清楚无误。',
  'published', 0, 1798401050000
),
(
  'mj_seed_cn_grad_7', 'system_notecv',
  '计算机考研复试（初试擦线逆袭上岸）：导师最看重简历哪 30 秒？',
  'academic', 'zh', '硕士研究生复试',
  '本科毕业设计复现 nnU-Net 肺结节分割并在公开数据集 LUNA16 上将 Dice 提升 1.8%',
  '某 985 高校计算机学院', '考研复试', '2026复试', '复试面试', '录取', '双非本科', '计算机科学', 1,
  '### 导师组现场提问\n1. 初试成绩里数学和专业课不错，你毕设里提到的 1.8% 提升是改了 Loss 还是数据增强？\n2. 如果没有消融实验证明，怎么排除随机种子波动？\n3. 读研期间具体想跟着课题组做哪个子方向？\n\n### 简历反哺建议\n复试简历严格 1 页，首屏亮初试各科明细，切勿写“求职意向/期望薪资”；毕设和复现代码链接比泛泛而谈的社团经历有用 10 倍。',
  'published', 0, 1798401060000
),
(
  'mj_seed_cn_arch_8', 'system_notecv',
  '头部券商投行/并购社招二面：Deal Sheet 脱敏尺度与财务模型手算',
  'ops-pivot', 'zh', '投行并购高级经理',
  '主导某高端制造上市公司 18 亿元跨境并购项目的财务尽调、估值建模与交易所问询回复',
  '头部券商投行部', '社招 5 年', '社招', '二面', '通过', '财经 211', '金融学', 1,
  '### 合伙人深挖点\n1. 问询函里关于商誉减值与业绩对赌的关键条款是怎么和对方律师谈下来的？\n2. 现场口算 EV/EBITDA 估值区间与并表后 EPS 增厚/摊薄逻辑。\n\n### 简历反哺建议\n投行/律所简历必须严格脱敏未公开项目客户名（用行业+体量代称），但交易角色、标的规模与过会/交割状态必须精确。',
  'published', 0, 1798401070000
),
(
  'mj_seed_en_swe_1', 'system_notecv',
  'Stripe Backend SWE Onsite: Deep Dive on Idempotency & Database Migration Claims',
  'global', 'en', 'Software Engineer (Backend)',
  'Designed idempotent ledger ingestion pipeline handling 12,000 req/s with zero double-charges during traffic spikes',
  'Stripe', '3 YoE', '2026 Rolling', 'Technical Deep Dive', 'Offer', 'US State Univ', 'Computer Science', 1,
  '### Follow-Up Grill Questions\n1. How did you handle idempotency key expiration vs. late-arriving webhook retries?\n2. Walk through the exact PostgreSQL locking behavior during your zero-downtime migration.\n3. What trade-off did you reject (e.g., 2PC vs. outbox pattern) and why?\n\n### Resume Takeaway\nNever inflate throughput numbers you cannot defend under whiteboard math; state the exact architecture trade-off cleanly.',
  'published', 0, 1798401080000
),
(
  'mj_seed_en_bigtech_2', 'system_notecv',
  'Google L4 SWE Screen: "So What?" Challenge on Performance Optimization Bullet',
  'global', 'en', 'Software Engineer L4',
  'Reduced gRPC tail latency (p99) by 41% across 14 microservices via connection pooling and protobuf payload pruning',
  'Google', '4 YoE', '2026', 'Round 1', 'Passed', 'US Univ', 'CS', 1,
  '### Interviewer Probe\n1. How did you prove latency improved user-facing SLOs rather than just synthetic benchmarks?\n2. Which profiling tool (`pprof`, OpenTelemetry traces) isolated the bottleneck?\n\n### Resume Takeaway\nUsing Google XYZ (`Accomplished X as measured by Y by doing Z`) passes ATS AND prepares your exact verbal story for Round 1.',
  'published', 0, 1798401090000
),
(
  'mj_seed_en_ib_3', 'system_notecv',
  'Wall Street IB Associate Superday: Walking Through a $420M Sell-Side M&A Deal Sheet',
  'global', 'en', 'Investment Banking Associate',
  'Built operating LBO and DCF models for a $420M industrial sell-side M&A mandate; authored management presentation and QoE Q&A',
  'Bulge Bracket IB (NYC)', '3 YoE', 'Lateral 2026', 'Final Round', 'Offer', 'US Target', 'Economics', 1,
  '### Superday Grilling\n1. Walk me through the exact working capital peg adjustment on that $420M deal.\n2. Why did the strategic buyer outbid sponsors by 1.5x EBITDA?\n\n### Resume Takeaway\nStick to strict 1-page US Letter WSO format with zero icons, zero photos, and a crisp Selected Transaction Experience section.',
  'published', 0, 1798401100000
),
(
  'mj_seed_en_uk_4', 'system_notecv',
  'London FinTech Senior PM Panel: Defending North-Star Conversion & UK 2-Page CV Scope',
  'global', 'en', 'Senior Product Manager',
  'Redesigned SMB KYC onboarding across UK and EU markets, lifting 7-day activation from 48% to 67% (+£2.4M ARR)',
  'London FinTech (Series C)', '6 YoE', '2026', 'Panel Round', 'Offer', 'Russell Group', 'Economics', 1,
  '### Panel Questions\n1. How did FCA compliance reviews constrain your onboarding funnel experiments?\n2. Which customer cohort saw the smallest lift, and what did you cut from Q3 roadmap?\n\n### Resume Takeaway\nFor UK senior roles, a photo-free 2-page A4 CV in British English with a crisp 3-line Personal Profile outperforms cramped 1-page US templates.',
  'published', 0, 1798401110000
);
