// 16 行业中英双语简历强动词、KPI 量化指标、弱词/AI 套话替换词库与 Google XYZ / STAR 单句评分器（零外部 API，纯本地毫秒级运行）

export interface ActionVerbCategory {
  id: string
  nameZh: string
  nameEn: string
  verbsEn: readonly string[]
  verbsZh: readonly string[]
  kpiHintsEn: readonly string[]
  kpiHintsZh: readonly string[]
  exampleBeforeEn: string
  exampleAfterEn: string
  exampleBeforeZh: string
  exampleAfterZh: string
}

export interface WeakVerbReplacement {
  weak: string
  lang: 'en' | 'zh'
  kind: 'weak' | 'ai-slop'
  whyEn: string
  whyZh: string
  alternatives: readonly string[]
}

export const ACTION_VERB_CATEGORIES: ReadonlyArray<ActionVerbCategory> = [
  {
    id: 'swe',
    nameZh: '软件工程与后端架构',
    nameEn: 'Software Engineering & Systems',
    verbsEn: ['Architected', 'Engineered', 'Migrated', 'Refactored', 'Eliminated', 'Reduced', 'Scaled', 'Automated', 'Provisioned', 'Hardened', 'Instrumented', 'Cut'],
    verbsZh: ['主导架构', '重构', '自研', '排查并根治', '压降', '扩容至', '打通', '迁移', '封装', '自动化构建', '治理', '落地'],
    kpiHintsEn: ['P99 latency (ms)', 'QPS / RPS throughput', 'Error rate / 5xx (%)', 'Cloud infra cost ($/mo)', 'CI build time (min)', 'SLA availability (99.99%)'],
    kpiHintsZh: ['P99 接口延迟（ms）', '峰值 QPS / 日均请求量', '错误率 / 超时率降幅（%）', '单月云资源成本节省（万元）', 'CI/CD 构建耗时缩短', '服务可用性（99.99%）'],
    exampleBeforeEn: 'Responsible for maintaining backend APIs and improving database performance.',
    exampleAfterEn: 'Re-indexed 14 PostgreSQL hot tables and introduced Redis write-through caching, cutting checkout P99 latency from 420ms to 78ms (-81%) at 18k QPS.',
    exampleBeforeZh: '负责维护后端接口并优化了数据库性能。',
    exampleAfterZh: '重构订单查询分库索引并引入 Redis 多级缓存，将核心链路 P99 延迟由 420ms 压降至 78ms（-81%），平稳支撑 1.8 万 QPS 大促峰值。',
  },
  {
    id: 'ai-data',
    nameZh: 'AI 算法、大模型与数据科学',
    nameEn: 'AI / ML & Data Science',
    verbsEn: ['Trained', 'Fine-tuned', 'Evaluated', 'Distilled', 'Quantized', 'Deployed', 'Curated', 'Benchmarked', 'Modeled', 'Forecasted', 'Calibrated', 'Accelerated'],
    verbsZh: ['训练并微调', '蒸馏量化', '构建评测集', '提升召回', '上线部署', '特征工程', '清洗标注', '提速推理', '建模预测', '对比消融', '降低幻觉', '优化显存'],
    kpiHintsEn: ['F1 / AUC / NDCG@10 lift', 'TTFT & tokens/sec', 'GPU VRAM / $/1M tokens', 'Hallucination rate drop', 'Offline-to-online CTR lift', 'Dataset scale (M rows)'],
    kpiHintsZh: ['AUC / F1 / NDCG@10 提升', '首字延迟 TTFT 与吞吐 tokens/s', '推理单价与显存降幅', '幻觉率 / 拒答准确率', '线上 CTR / GMV 实验净增', '语料与样本规模'],
    exampleBeforeEn: 'Worked on RAG chatbot using LLMs for internal customer support.',
    exampleAfterEn: 'Built hybrid BM25 + dense-vector RAG pipeline with reranking across 420k support docs, lifting exact-answer accuracy from 61% to 88% while cutting inference cost 44%.',
    exampleBeforeZh: '参与基于大模型的 RAG 客服问答机器人研发。',
    exampleAfterZh: '设计 BM25+向量双路召回与 Rerank 重排流水线覆盖 42 万篇知识文档，将一次命中率由 61% 提升至 88%，单次调用成本下降 44%。',
  },
  {
    id: 'product',
    nameZh: '产品经理与增长策略',
    nameEn: 'Product Management & Growth',
    verbsEn: ['Shipped', 'Scoped', 'Prioritized', 'Launched', 'Validated', 'Monetized', 'Streamlined', 'Segmented', 'Retained', 'Converted', 'Decommissioned', 'Owned'],
    verbsZh: ['主导策划', '从 0 到 1 上线', '梳理并重构', '拉动留存', '推动转化', 'AB 实验验证', '定调路线图', '推进商业化', '拆解漏斗', '止损下线', '统筹交付', '提升复购'],
    kpiHintsEn: ['D7 / D30 retention (+pp)', 'Activation / conversion rate', 'ARR / GMV incremental ($)', 'NPS / CSAT score', 'Time-to-value reduction', 'Adoption across MAU'],
    kpiHintsZh: ['次留 / 30 日留存提升（+pp）', '注册到付费漏斗转化率', '新增 ARR / GMV 流水', 'NPS 满意度与客诉降幅', '核心任务完成时长', '覆盖 MAU / 付费渗透率'],
    exampleBeforeEn: 'Helped design a new onboarding flow to increase user retention.',
    exampleAfterEn: 'Redesigned 5-step signup into a 2-step interactive template picker via 4 A/B experiments, lifting Day-7 activation from 29% to 43% (+14pp) and adding $1.4M ARR.',
    exampleBeforeZh: '协助优化新用户引导流程，提升了用户留存。',
    exampleAfterZh: '通过 4 轮 AB 实验将 5 步注册精简为 2 步模板直选引导，新客 7 日留存由 29% 提升至 43%（+14pp），年化新增营收 ¥680 万。',
  },
  {
    id: 'finance',
    nameZh: '金融、投行、量化与财会',
    nameEn: 'Finance, Investment Banking & Accounting',
    verbsEn: ['Underwrote', 'Valued', 'Structured', 'Audited', 'Modeled', 'Reconciled', 'Closed', 'Advised', 'Hedged', 'Allocated', 'Forecasted', 'Syndicated'],
    verbsZh: ['独立搭建估值模型', '主承销', '完成尽调', '主导交割', '统筹审计', '核对并平账', '风控测算', '撰写招股/可研报告', '对冲敞口', '压降资金成本', '编制合并报表', '推动过会'],
    kpiHintsEn: ['Deal size ($M / $B)', 'DCF / LBO IRR & MOIC', 'Variance accuracy (%)', 'Close cycle days saved', 'Basis points (bps) saved', 'Audit findings resolved'],
    kpiHintsZh: ['交易 / 募资规模（亿元）', 'IRR / MOIC 回报测算', '预算偏差率收敛（%）', '月结 / 合并报表天数缩短', '融资成本压降（bp）', '合规零重大缺陷'],
    exampleBeforeEn: 'Assisted senior bankers with financial models and pitch decks for M&A deals.',
    exampleAfterEn: 'Built 3-statement DCF & LBO models for 3 mid-market SaaS buyouts ($180M–$420M EV), supporting management presentations that closed a $265M sell-side mandate.',
    exampleBeforeZh: '协助项目组完成并购项目的财务模型和路演 PPT。',
    exampleAfterZh: '独立搭建 3 宗硬科技并购标的（估值 8–22 亿元）的三表联动与 DCF/LBO 估值模型，支撑核心买方谈判并顺利完成 14.5 亿元控股权交割。',
  },
  {
    id: 'consulting',
    nameZh: '战略咨询与商业分析',
    nameEn: 'Management Consulting & Strategy',
    verbsEn: ['Diagnosed', 'Synthesized', 'Quantified', 'Structured', 'Recommended', 'Turned around', 'Benchmarked', 'Sized', 'Aligned', 'Captured', 'Unlocked', 'Devised'],
    verbsZh: ['诊断定位', '拆解测算', '输出战略方案', '对标拆解', '推动落地', '扭亏提效', '测算市场空间', '对齐高层共识', '梳理组织流程', '建立定价模型', '降本增效', '复盘归因'],
    kpiHintsEn: ['EBITDA margin (+bps)', 'Cost savings run-rate ($M)', 'Market share gain (+pp)', 'Payback period (months)', 'C-suite workshops led', 'SKU / process reduction'],
    kpiHintsZh: ['EBITDA 利润率提升（+bps）', '年化降本金额（万元）', '核心区域市占率提升', '投资回收期缩短', '向 VP/CEO 汇报采纳项', 'SKU / 冗余流程精简比例'],
    exampleBeforeEn: 'Conducted market research and made recommendations for retail client.',
    exampleAfterEn: 'Diagnosed SKU profitability across 1,400 retail stores and rationalized bottom-18% assortment, capturing $11.2M annualized EBITDA uplift within 2 quarters.',
    exampleBeforeZh: '为零售客户开展市场调研并提出了优化建议。',
    exampleAfterZh: '诊断华东区 1,400 家门店 SKU 毛利结构并关停尾部 18% 低效品项，2 个季度内兑现年化 EBITDA 净增 ¥4,200 万。',
  },
  {
    id: 'design',
    nameZh: 'UI/UX 与视觉体验设计',
    nameEn: 'Product Design, UX & Brand',
    verbsEn: ['Redesigned', 'Prototyped', 'Systematized', 'Tested', 'Unified', 'Crafted', 'Simplified', 'Audited', 'Standardized', 'Illustrated', 'Shipped', 'Elevated'],
    verbsZh: ['主导改版', '搭建设计系统', '输出高保真原型', '开展可用性测试', '统一视觉规范', '重构交互动线', '降噪提效', '无障碍合规改造', '沉淀组件库', '定义品牌视觉', '全链路跟进还原', '提升完播/点击'],
    kpiHintsEn: ['Task completion rate (%)', 'SUS usability score', 'Design token adoption (%)', 'Checkout drop-off reduction', 'WCAG AA contrast pass', 'UI dev handoff speed'],
    kpiHintsZh: ['核心任务完成率（%）', 'SUS 可用性评分', '设计组件复用率（%）', '下单/表单流失率降幅', 'WCAG AA 无障碍通过率', '研发还原走查工时降幅'],
    exampleBeforeEn: 'Created wireframes and mockups for mobile checkout screen.',
    exampleAfterEn: 'Unified 42 fragmented components into a WCAG-AA Figma token library and streamlined mobile checkout from 4 screens to 1, reducing cart abandonment by 19%.',
    exampleBeforeZh: '负责移动端结算页面的线框图与视觉稿设计。',
    exampleAfterZh: '整合 42 套零散控件为多端 Design Token 组件库并将移动端结算页从 4 屏收敛为 1 屏，购物车跳失率下降 19%，研发走查返工减少 55%。',
  },
  {
    id: 'marketing',
    nameZh: '市场营销、SEO 与内容投放',
    nameEn: 'Marketing, Growth SEO & Demand Gen',
    verbsEn: ['Grew', 'Acquired', 'Ranked', 'Converted', 'Segmented', 'Positioned', 'Repositioned', 'Negotiated', 'Produced', 'Amplified', 'Optimized', 'Captured'],
    verbsZh: ['拉升自然流量', '操盘投放', '策划爆款活动', '压降获客成本', '搭建内容矩阵', '提升 ROI', '精细化分层触达', '促成跨界联名', '冷启动破圈', '优化着陆页转化', '沉淀私域资产', '主导品牌升级'],
    kpiHintsEn: ['Organic traffic (MoM / YoY)', 'CAC & LTV:CAC ratio', 'ROAS / ROI multiplier', 'MQL-to-SQL conversion (%)', 'Top-3 SERP keywords', 'Email CTR & open rate'],
    kpiHintsZh: ['自然搜索流量增长（%）', '获客成本 CAC 降幅', '投放 ROI / ROAS 倍数', '线索到商机转化率', '核心词首页占位数量', '自然裂变转发率'],
    exampleBeforeEn: 'Managed social media accounts and ran paid ad campaigns.',
    exampleAfterEn: 'Rebuilt programmatic SEO landing architecture across 120 high-intent pages, scaling non-brand organic signups 3.4x (from 4.2k to 14.3k/mo) while cutting paid CAC 28%.',
    exampleBeforeZh: '负责公司社交媒体账号运营和付费广告投放。',
    exampleAfterZh: '重构 120 个高意图 SEO 落地页与小红书种草矩阵，6 个月内自然月注册量由 4,200 增至 14,300（3.4 倍），综合获客成本 CAC 压降 28%。',
  },
  {
    id: 'ops',
    nameZh: '运营与供应链管理',
    nameEn: 'Operations & Supply Chain',
    verbsEn: ['Streamlined', 'Consolidated', 'Renegotiated', 'Balanced', 'Automated', 'Expedited', 'Reduced', 'Scheduled', 'Standardized', 'Tracked', 'Cleared', 'Coordinated'],
    verbsZh: ['梳理并压缩链路', '统筹调度', '议价降本', '压降库存周转天数', '搭建 SOP 体系', '提升履约准时率', '治理客诉闭环', '自动化对账', '优化仓配路由', '拉升产能利用率', '保障大促峰值', '淘汰尾部供应商'],
    kpiHintsEn: ['Inventory turnover days', 'OTIF on-time delivery (%)', 'Unit fulfillment cost ($)', 'Supplier cost reduction (%)', 'Ticket SLA response time', 'Defect / return rate (%)'],
    kpiHintsZh: ['库存周转天数（天）', '准时足额交付率 OTIF（%）', '单件履约成本降幅', '采购年降比例（%）', '工单 SLA 响应时长', '退货 / 损耗率压降'],
    exampleBeforeEn: 'Handled logistics scheduling and vendor communication for warehouse.',
    exampleAfterEn: 'Renegotiated 9 regional freight contracts and introduced automated wave-picking SOPs, lifting OTIF delivery from 91.4% to 98.6% and saving $640k/yr in logistics spend.',
    exampleBeforeZh: '负责仓库物流排期和供应商日常沟通对接。',
    exampleAfterZh: '重谈 9 家干线承运商阶梯报价并落地波次拣选 SOP，准时交付率由 91.4% 提至 98.6%，全年节省仓储物流费用 ¥380 万。',
  },
  {
    id: 'sales',
    nameZh: 'B2B 销售、大客户与商务拓展',
    nameEn: 'Enterprise Sales, Account Management & BD',
    verbsEn: ['Closed', 'Exceeded', 'Expanded', 'Prospected', 'Negotiated', 'Renewed', 'Won', 'Built', 'Converted', 'Retained', 'Penetrated', 'Upsold'],
    verbsZh: ['独立签单', '超额达成指标', '开拓标杆大客户', '推动续约增购', '谈判回款', '搭建渠道代理网络', '打穿重点行业', '缩短成交周期', '挽回流失风险客户', '实现零坏账', '联合交付方案', '提升客单价'],
    kpiHintsEn: ['Quota attainment (% of target)', 'Net-new ARR closed ($)', 'Net Dollar Retention (NDR %)', 'Average contract value (ACV)', 'Sales cycle days reduced', 'Win rate vs competitors'],
    kpiHintsZh: ['年度业绩达成率（%）', '新增签约回款金额（万元）', '老客净留存率 NDR（%）', '平均客单价 ACV 提升', '成单周期缩短（天）', '标杆客户招投标中标率'],
    exampleBeforeEn: 'Met with enterprise clients to pitch software products and manage renewals.',
    exampleAfterEn: 'Closed $2.8M net-new ARR across 14 Fortune 1000 logos (142% of annual quota), expanding net dollar retention to 124% while shortening enterprise close cycles by 21 days.',
    exampleBeforeZh: '拜访政企客户介绍产品方案并跟进续费回款。',
    exampleAfterZh: '全年独立签下 14 家头部政企标杆客户，完成新签回款 ¥1,680 万（年度指标达成率 142%），老客 NDR 达 124%，平均签单周期缩短 21 天。',
  },
  {
    id: 'hr',
    nameZh: '人力资源、招聘与组织发展',
    nameEn: 'HR, Talent Acquisition & People Ops',
    verbsEn: ['Recruited', 'Sourced', 'Reduced', 'Designed', 'Implemented', 'Onboarded', 'Retained', 'Calibrated', 'Benchmarked', 'Facilitated', 'Resolved', 'Standardized'],
    verbsZh: ['独立闭环招聘', '搭建人才梯队', '压降入职周期', '重构绩效与职级体系', '提升 Offer 接受率', '降低核心流失率', '统筹校招宣讲', '优化薪酬宽带', '落地培训认证', '处理劳动合规', '建立面试官题库', '推动组织诊断'],
    kpiHintsEn: ['Time-to-fill (days)', 'Offer acceptance rate (%)', 'First-year retention (%)', 'Cost-per-hire reduction', 'Headcount delivered (#)', 'eNPS / engagement score'],
    kpiHintsZh: ['平均招聘周期 TTF（天）', 'Offer 接受率提升（%）', '试用期 / 首年留存率', '单人招聘成本降幅', '年度满编交付人数', '员工敬业度 eNPS'],
    exampleBeforeEn: 'Helped screen resumes and schedule interviews for engineering roles.',
    exampleAfterEn: 'Closed 38 senior engineering hires in 9 months, cutting average time-to-fill from 64 to 39 days and lifting offer acceptance from 68% to 86% via structured scorecards.',
    exampleBeforeZh: '协助筛选技术岗位简历并安排候选人面试。',
    exampleAfterZh: '9 个月内闭环交付 38 名中高级研发岗位，推行结构化面试评估表后平均招聘周期由 64 天压至 39 天，Offer 接受率由 68% 提升至 86%。',
  },
  {
    id: 'legal',
    nameZh: '法务、合规与知识产权',
    nameEn: 'Legal, Compliance & IP',
    verbsEn: ['Drafted', 'Negotiated', 'Mitigated', 'Cleared', 'Filed', 'Structured', 'Audited', 'Defended', 'Standardized', 'Advised', 'Resolved', 'Secured'],
    verbsZh: ['起草并审阅', '主谈核心条款', '排查并化解合规风险', '主导知识产权布局', '应诉与仲裁代理', '搭建合同范本库', '完成数据合规认证', '缩短审批时效', '出具专项法律意见', '把控投融资交割', '挽回经济损失', '通过监管检查'],
    kpiHintsEn: ['Contracts negotiated (# / $)', 'Review turnaround time (hrs)', 'Litigation / dispute recovery', 'Patents / trademarks granted', 'ISO / GDPR / SOC2 audit pass', 'Compliance incident rate (0)'],
    kpiHintsZh: ['年审阅合同份数与标的总额', '合同法审平均响应时效', '维权/仲裁止损金额', '授权发明专利 / 软著数量', 'GDPR / 等保合规一次过审', '重大合规事故零发生'],
    exampleBeforeEn: 'Reviewed vendor agreements and advised teams on privacy regulations.',
    exampleAfterEn: 'Standardized 26 SaaS MSA & DPA playbooks across EU/US jurisdictions, slashing commercial contract turnaround from 9 days to 36 hours while achieving zero GDPR audit findings.',
    exampleBeforeZh: '审阅日常供应商合同并提供隐私合规咨询。',
    exampleAfterZh: '建立覆盖中欧美三地的 26 套标准 SaaS 合同与 DPA 谈判手册，商务合同审批周期由 9 天压至 36 小时，保障 GDPR 与等保三级零缺陷通过。',
  },
  {
    id: 'healthcare',
    nameZh: '医疗、临床护理与生物医药',
    nameEn: 'Healthcare, Clinical Nursing & Biotech',
    verbsEn: ['Administered', 'Triaged', 'Stabilized', 'Assessed', 'Coordinated', 'Educated', 'Documented', 'Monitored', 'Reduced', 'Led', 'Validated', 'Maintained'],
    verbsZh: ['独立管床与抢救配合', '规范执行临床操作', '精准分诊评估', '主导多学科协作', '开展患者健康宣教', '严控院感与差错', '推进临床试验入组', '维护核心生命支持设备', '降低不良事件率', '带教规培实习生', '撰写临床病历/论文', '通过三甲评审'],
    kpiHintsEn: ['Patient load / nurse-to-patient ratio', 'Medication error rate (0%)', 'Readmission / infection drop', 'HCAHPS satisfaction (%)', 'Clinical trial enrollment (#)', 'Certifications (RN/BSN/ACLS)'],
    kpiHintsZh: ['日均管床数 / 危重症救治例数', '给药与护理零差错记录', '院感 / 压疮发生率降幅', '患者满意度测评（%）', '临床试验受试者入组达成率', '执业资质与三甲质控评分'],
    exampleBeforeEn: 'Took care of ICU patients and updated electronic health records.',
    exampleAfterEn: 'Managed 2–3 high-acuity ventilated ICU patients per shift (CRRT, arterial lines, Epic EHR), spearheading bedside handoff protocol that reduced unit falls 34% over 12 months.',
    exampleBeforeZh: '负责 ICU 患者日常护理及电子病历记录。',
    exampleAfterZh: '独立承担每班 2–3 例重症机械通气与 CRRT 患者特护，推行床旁结构化交接班核查单后病区非计划拔管与跌倒事件 12 个月内下降 34%，全年护理零差错。',
  },
  {
    id: 'academic',
    nameZh: '科研、博士申请与高校教职',
    nameEn: 'Academic Research, PhD & Faculty',
    verbsEn: ['Published', 'Proposed', 'Proved', 'Developed', 'Secured', 'Open-sourced', 'Mentored', 'Lectured', 'Reviewed', 'Collaborated', 'Investigated', 'Synthesized'],
    verbsZh: ['以第一作者发表', '提出并证明', '主持/主研基金课题', '开源代码与基准集', '指导本科/硕士生', '独立讲授课程', '担任顶会审稿人', '搭建实验平台', '攻克核心瓶颈', '刷新 SOTA 指标', '申请授权发明专利', '获邀大会口头报告'],
    kpiHintsEn: ['Venue tier (CCF-A / Nature / IEEE)', 'Citations & h-index / Stars', 'Grant funding awarded ($)', 'SOTA benchmark gain (+pts)', 'Students supervised (#)', 'Teaching eval score (/5.0)'],
    kpiHintsZh: ['顶会/期刊等级（CCF-A / SCI Q1）', 'Google Scholar 引用 / GitHub Stars', '获批科研经费金额（万元）', '公开基准提升幅度（+F1/Acc）', '联合指导学生人数', '课程评教得分'],
    exampleBeforeEn: 'Did research on graph neural networks and helped write a paper.',
    exampleAfterEn: 'First-authored NeurIPS 2025 spotlight paper on sparse graph transformers (+4.2% macro-F1 on OGB-Papers100M); open-sourced PyTorch repo with 1.3k GitHub stars and 42 citations.',
    exampleBeforeZh: '开展图神经网络相关研究并参与论文撰写。',
    exampleAfterZh: '以第一作者在 NeurIPS 2025（CCF-A）发表稀疏图 Transformer 论文，在 OGB 基准刷新 SOTA（+4.2% F1），开源框架获 1.3k GitHub Stars 并被同行引用 42 次。',
  },
  {
    id: 'hardware',
    nameZh: '硬件、嵌入式、芯片与制造',
    nameEn: 'Hardware, Embedded, Silicon & Manufacturing',
    verbsEn: ['Designed', 'Taped out', 'Verified', 'Brought up', 'Debugged', 'Optimized', 'Qualified', 'Simulated', 'Reduced', 'Migrated', 'Automated', 'Released'],
    verbsZh: ['完成原理图与 PCB 设计', '主导流片与点亮', '搭建自动化测试工装', '攻克 EMC/EMI 整改', '压降 BOM 成本', '提升产线良率', '开发底层驱动与 RTOS', '完成热仿真与可靠性验证', '推进量产导入 NPI', '缩减待机功耗', '排查硬件偶发故障', '通过车规/安规认证'],
    kpiHintsEn: ['BOM cost reduction ($/unit)', 'Mass-production yield (%)', 'Standby power (µA / mW)', 'EMI/EMC first-pass cert', 'Clock freq / area ppa (%)', 'Field failure rate (DPPM)'],
    kpiHintsZh: ['单机 BOM 成本下降（%）', '量产直通率 / 良率（%）', '待机功耗压降（mW / µA）', 'EMC/安规一次性过检', 'PPA 面积/功耗/主频指标', '售后不良率 DPPM 降幅'],
    exampleBeforeEn: 'Worked on PCB layout and firmware testing for IoT sensors.',
    exampleAfterEn: 'Led 6-layer STM32H7 PCB bring-up and DMA low-power firmware, cutting sleep current from 420µA to 28µA (15x battery life) and trimming BOM cost $3.40/unit across 120k volume.',
    exampleBeforeZh: '参与物联网传感器的 PCB 布局与固件测试。',
    exampleAfterZh: '主导 6 层 STM32H7 硬件点亮与 DMA 低功耗固件开发，将休眠电流从 420µA 压降至 28µA，12 万台量产规模下单机 BOM 成本降低 ¥24，一次通过 CE/FCC 认证。',
  },
  {
    id: 'public',
    nameZh: '考公、央国企与综合行政',
    nameEn: 'Public Sector, Civic Administration & SOE',
    verbsEn: ['Administered', 'Drafted', 'Coordinated', 'Audited', 'Delivered', 'Digitized', 'Enforced', 'Compiled', 'Oversaw', 'Improved', 'Streamlined', 'Facilitated'],
    verbsZh: ['起草重要公文材料', '统筹督办专项工作', '推进数字化政务改革', '组织大型党建/会务', '规范经费预算与内控', '妥善处置信访/舆情', '压缩审批流转时限', '完成年度考核迎检', '协调跨部门联席会', '落实安全生产检查', '编撰政策汇编', '获评年度优秀公务员/员工'],
    kpiHintsEn: ['Processing time reduced (%)', 'Public budget managed ($)', 'Citizens / cases served (#)', 'Audit compliance score', 'Cross-agency initiatives (#)', 'Policy briefs published'],
    kpiHintsZh: ['审批/办件时限压减（%）', '统筹专项经费规模（万元）', '服务群众/企业办件量', '年度党建/内审考核等级', '跨部门督办事项按期完成率', '获领导批示或刊发稿件数'],
    exampleBeforeEn: 'Responsible for writing reports and organizing meetings for the department.',
    exampleAfterEn: 'Digitized municipal permit intake across 6 bureaus, cutting resident approval turnaround from 14 to 4 business days (-71%) across 18,500 annual filings with 99.4% audit accuracy.',
    exampleBeforeZh: '负责科室日常文字材料起草及各类会议组织工作。',
    exampleAfterZh: '统筹起草专项汇报与政策解读材料 46 篇（12 篇获市局刊发），牵头梳理跨科室一网通办清单，将企业审批流转时限由 14 个工作日压减至 4 个工作日（-71%）。',
  },
  {
    id: 'leadership',
    nameZh: '团队管理与高管 P&L 经营',
    nameEn: 'Engineering / Business Leadership & Executive',
    verbsEn: ['Scaled', 'Turned around', 'Owned', 'Restructured', 'Delivered', 'Aligned', 'Mentored', 'Expanded', 'Protected', 'Orchestrated', 'Consolidated', 'Accelerated'],
    verbsZh: ['从 0 到 1 组建团队', '全盘执掌 P&L 损益', '主导组织变革', '实现扭亏为盈', '搭建梯队培养机制', '打通产研销协同', '统筹跨国交付', '稳住核心留存', '推动并购投后整合', '实现业绩倍增', '压降管理费率', '向董事会交付战略目标'],
    kpiHintsEn: ['P&L revenue & EBITDA ($M)', 'Org size managed (# / sites)', 'Promotion & retention rate', 'Delivery velocity lift (%)', 'YoY revenue CAGR (%)', 'Post-merger synergy ($M)'],
    kpiHintsZh: ['独立核算营收与净利（亿元）', '管理跨地域团队规模（人）', '骨干留存与内部晋升率', '交付效率 / 人效提升（%）', '连续 3 年复合增速 CAGR', '投后整合协同收益'],
    exampleBeforeEn: 'Managed a team of engineers and oversaw quarterly product deliveries.',
    exampleAfterEn: 'Scaled multi-site platform org from 12 to 48 engineers across 3 time zones, cutting release lead time 58% while maintaining 95% senior retention and $24M ARR platform reliability.',
    exampleBeforeZh: '管理研发团队并统筹每季度的产品版本交付。',
    exampleAfterZh: '带领 48 人跨地域产研团队承接 ¥1.8 亿元核心产品线 P&L，重构敏捷交付与职级梯队，将大版本交付周期缩短 58%，核心骨干年度留存率达 95%。',
  },
]

export const WEAK_VERB_REPLACEMENTS: ReadonlyArray<WeakVerbReplacement> = [
  { weak: 'responsible for', lang: 'en', kind: 'weak', whyEn: 'Describes a job description, not what you personally achieved.', whyZh: '只描述岗位职责，没有体现你的个人动作与产出。', alternatives: ['Owned', 'Architected', 'Led', 'Delivered', 'Executed'] },
  { weak: 'worked on', lang: 'en', kind: 'weak', whyEn: 'Vague verb that hides your actual contribution.', whyZh: '过于模糊，看不出你到底做了什么。', alternatives: ['Built', 'Engineered', 'Shipped', 'Implemented', 'Refactored'] },
  { weak: 'helped with', lang: 'en', kind: 'weak', whyEn: 'Minimizes your ownership and sounds passive.', whyZh: '显得被动且弱化了你的核心贡献。', alternatives: ['Partnered to launch', 'Co-authored', 'Accelerated', 'Enabled', 'Streamlined'] },
  { weak: 'assisted in', lang: 'en', kind: 'weak', whyEn: 'Weak passive phrasing common in entry-level drafts.', whyZh: '典型的弱动词开场，缺少主动性。', alternatives: ['Supported via', 'Executed', 'Prepared', 'Coordinated', 'Automated'] },
  { weak: 'spearheaded', lang: 'en', kind: 'ai-slop', whyEn: 'Top-3 ChatGPT resume cliché flagged by recruiters.', whyZh: '高频 AI 生成套话，欧美招聘官一眼出戏。', alternatives: ['Led', 'Directed', 'Launched', 'Built', 'Drove'] },
  { weak: 'delved into', lang: 'en', kind: 'ai-slop', whyEn: 'Classic LLM fingerprint never used in human resumes.', whyZh: '典型大模型痕迹词，真实简历中应避免。', alternatives: ['Analyzed', 'Audited', 'Investigated', 'Diagnosed'] },
  { weak: 'synergized', lang: 'en', kind: 'ai-slop', whyEn: 'Empty corporate buzzword with zero concrete meaning.', whyZh: '空洞的职场黑话，没有任何信息量。', alternatives: ['Unified', 'Aligned', 'Consolidated', 'Integrated'] },
  { weak: 'leveraged', lang: 'en', kind: 'ai-slop', whyEn: 'Overused filler; state the concrete technical or business verb.', whyZh: '高频水词，直接写具体动作更有力。', alternatives: ['Used', 'Applied', 'Built with', 'Deployed'] },
  { weak: '负责', lang: 'zh', kind: 'weak', whyEn: 'Generic duty phrasing in Chinese resumes.', whyZh: '像岗位说明书抄来的，缺少具体动作和结果。', alternatives: ['主导', '独立搭建', '统筹落地', '重构', '压降'] },
  { weak: '参与', lang: 'zh', kind: 'weak', whyEn: 'Sounds peripheral; clarify your exact module.', whyZh: '显得边缘化，应直接写明你独立承担的子模块动作。', alternatives: ['核心承担', '独立实现', '主研', '攻克', '交付'] },
  { weak: '协助', lang: 'zh', kind: 'weak', whyEn: 'Passive helper tone.', whyZh: '过于谦虚弱化了贡献度，建议直述具体产出。', alternatives: ['配合完成并提效', '支撑落地', '独立撰写', '推动闭环'] },
  { weak: '赋能', lang: 'zh', kind: 'ai-slop', whyEn: 'Overused Chinese internet buzzword.', whyZh: '高频互联网黑话/AI 味，直接写帮业务提升了什么数字。', alternatives: ['提升', '助力业务增收', '将效率提升', '缩短耗时'] },
  { weak: '抓手', lang: 'zh', kind: 'ai-slop', whyEn: 'Empty jargon without concrete mechanism.', whyZh: '空洞大词，换成具体的机制、工具或策略名称。', alternatives: ['核心策略', '自动化机制', '分层触达方案', '关键指标'] },
  { weak: '形成闭环', lang: 'zh', kind: 'ai-slop', whyEn: 'Vague cliché; explain the measurable outcome instead.', whyZh: '泛泛套话，直接说明打通了哪两个环节并带来多少提升。', alternatives: ['打通全链路并将转化率提升', '实现自动化流转', '将处理周期缩短'] },
]

export interface BulletScoreResult {
  score: number
  grade: 'S' | 'A' | 'B' | 'C'
  hasStrongVerb: boolean
  hasMetric: boolean
  hasMethod: boolean
  lengthOk: boolean
  slopHits: string[]
  tips: string[]
}

const ALL_STRONG_EN = new Set(
  ACTION_VERB_CATEGORIES.flatMap(c => c.verbsEn.map(v => v.toLowerCase())),
)
const ALL_STRONG_ZH = ACTION_VERB_CATEGORIES.flatMap(c => c.verbsZh)

export function evaluateBulletXyz(raw: string, lang: 'zh' | 'en'): BulletScoreResult {
  const text = raw.replace(/^[-*•\s]+/, '').trim()
  if (!text) {
    return {
      score: 0,
      grade: 'C',
      hasStrongVerb: false,
      hasMetric: false,
      hasMethod: false,
      lengthOk: false,
      slopHits: [],
      tips: [lang === 'zh' ? '请先输入一条简历经历要点。' : 'Enter a resume bullet point to score it.'],
    }
  }

  const lower = text.toLowerCase()
  const slopHits: string[] = []
  for (const w of WEAK_VERB_REPLACEMENTS) {
    if (w.lang === lang && lower.includes(w.weak.toLowerCase())) {
      slopHits.push(w.weak)
    }
  }

  const hasMetric = /(\d+(?:\.\d+)?\s*(?:%|pp|bp|bps|ms|s|x|倍|万|亿|千|天|小时|个|家|例|篇|k|m|b|\+)|[$¥€£]\s*\d+)/i.test(text)
  const hasMethod =
    lang === 'zh'
      ? /(?:通过|基于|采用|引入|使用|结合|重构|设计|搭建|推行)/.test(text)
      : /\b(?:by|via|using|through|with|across|into|from)\b/i.test(text)

  const firstWord = text.split(/\s+/)[0]?.replace(/[^a-zA-Z-]/g, '').toLowerCase() ?? ''
  const hasStrongVerb =
    lang === 'en'
      ? ALL_STRONG_EN.has(firstWord) || (/^[A-Z][a-z-]+(?:ed|lt|nt|pt|wn)$/.test(text.split(/\s+/)[0] ?? '') && !slopHits.length)
      : ALL_STRONG_ZH.some(v => text.startsWith(v) || text.slice(0, 8).includes(v))

  const wordCount = lang === 'en' ? text.split(/\s+/).filter(Boolean).length : text.replace(/\s+/g, '').length
  const lengthOk = lang === 'en' ? wordCount >= 12 && wordCount <= 36 : wordCount >= 22 && wordCount <= 75

  let score = 20
  if (hasStrongVerb) score += 25
  if (hasMetric) score += 30
  if (hasMethod) score += 15
  if (lengthOk) score += 10
  score -= Math.min(30, slopHits.length * 12)
  score = Math.max(0, Math.min(100, score))

  const tips: string[] = []
  if (!hasStrongVerb) {
    tips.push(
      lang === 'zh'
        ? '开头缺少强动作动词：把“负责/参与”换成具体动作（如“主导架构 / 重构 / 压降 / 从 0 到 1 上线”）。'
        : 'Start with a strong action verb (e.g., Architected, Shipped, Reduced, Closed) instead of passive phrasing.',
    )
  }
  if (!hasMetric) {
    tips.push(
      lang === 'zh'
        ? '缺少可量化数字（Y）：补上前后对比百分比、耗时（ms/天）、规模（用户/营收）或节省成本。'
        : 'Missing quantified impact (Y): add %, latency, revenue ($), scale (# users/deals), or before → after delta.',
    )
  }
  if (!hasMethod) {
    tips.push(
      lang === 'zh'
        ? '补充实现手段（Z）：说明“通过/基于什么技术、策略或机制”达成该结果。'
        : 'Clarify the mechanism (Z): specify how you achieved it ("by / via / using ...").',
    )
  }
  if (!lengthOk) {
    tips.push(
      lang === 'zh'
        ? wordCount < 22
          ? '单条过短（建议 25–65 字），信息密度偏低，容易显得空洞。'
          : '单条过长（超过 75 字），建议拆成 2 条或删减修饰语，确保 1–2 行内扫完。'
        : wordCount < 12
          ? 'Bullet is too brief (aim for 14–32 words) to carry Action + Method + Metric.'
          : 'Bullet is too dense (>36 words); trim filler so recruiters can scan it in 1–2 lines.',
    )
  }
  if (slopHits.length > 0) {
    tips.push(
      lang === 'zh'
        ? `检测到弱动词/AI 套话：${slopHits.join('、')}，建议替换为具体业务动词。`
        : `Replace weak/AI-cliché phrases (${slopHits.join(', ')}) with concrete ownership verbs.`,
    )
  }

  const grade: BulletScoreResult['grade'] = score >= 88 ? 'S' : score >= 72 ? 'A' : score >= 52 ? 'B' : 'C'
  return { score, grade, hasStrongVerb, hasMetric, hasMethod, lengthOk, slopHits, tips }
}
