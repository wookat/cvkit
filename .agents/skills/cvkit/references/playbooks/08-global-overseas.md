# Playbook 08 · 国际出海与海外求职 / 留学（欧美 ATS · 欧新港澳 · 日企双表 · 海外留学）

> 适用场景：`global-us-uk` | `global-eu-apac` | `global-japan` | `global-overseas-study`
> **核心铁律**：不同国家/地区的招聘法律与文化底线天差地别——在北美放照片与年龄会被直接拒稿，而在日本缺少规范职务经历书结构会直接落选。

---

## 1. 欧美澳外企 ATS Blind (`global-us-uk`)

- **硬性合规配置（调用 `resume_style_set` 必设）**：
  - `paperSize: "letter"`（US / Canada）或 `"a4"`（UK / AU）
  - **`atsBlind: true`**（自动隐藏头像！）
  - 推荐皮肤：`fg_01_ivy_classic` / `fg_02_silicon_mono` / `template_list({ query: "ATS", lang: "en" })`
- **绝对禁区（EEO 反歧视法律红线）**：
  - ❌ 严禁头像照片（Photo / Headshot）
  - ❌ 严禁出生日期/年龄、性别、婚姻状况、国籍/民族、政治面貌、详细门牌地址（仅写 `City, State` 或 `London, UK`）
  - ❌ 严禁第一人称代词（`I`, `me`, `my`, `we`, `our`）
- **Google XYZ 英文黄金公式**：
  - `Accomplished [X] as measured by [Y], by doing [Z].`
  - 过去经历用**过去式强动词**开头（`Architected`, `Spearheaded`, `Engineered`, `Reduced`, `Automated`, `Delivered`, `Scaled`）；当前在职岗位用现在式动词开头。
  - 严禁弱开头：`Responsible for...`, `Helped with...`, `Worked on...`, `Assisted in...`。
- **页数铁律**：0–7 年经验严格 **1 Page**；8+ 年资深/管理岗可 2 Pages（第 2 页 ≥ 60%）。

---

## 2. 欧洲 / 新加坡 / 港澳外企 (`global-eu-apac`)

- **纸张**：标准 **A4**；语言通常为英文（港澳/新马中资出海可用英文主稿或中英双语版）。
- **加分必填信息**：
  - **Work Authorization / Visa Status**：如 `HK IANG Visa (No Sponsorship Required)` / `Eligible for Singapore EP` / `EU Work Permit`；
  - **Languages**：带标准分级（`English: Fluent / IELTS 7.5 (C1)`, `Mandarin: Native`, `Cantonese: Conversational`）；
  - **国内公司背景一句话消歧**：面对海外 HR 时，为国内非全球家喻户晓的公司加 3–5 词注脚（如 `Meituan (China's largest local-services platform, 700M+ users)`）。

---

## 3. 日企双表规范（履历书 / 职务经历书 · `global-japan`）

- **结构定位**：在 cvkit 中重点产出高专业度的 **「職務経歴書（Shokumu Keirekisho）」**（A4 2 页为日本企业最标准篇幅，可导出 PDF 与履历书配套投递）。
- **标准模块顺序**：
  1. **ヘッダー（基本情報）**：氏名、連絡先、日本語能力（JLPT N1/N2 · ビジネスレベル）、在留資格（技人国等）、証明写真；
  2. **職務要約**：3–4 行客观概括职历年数、专长领域与核心贡献；
  3. **職務経歴（逆編年体 / 倒序）**：每家公司注明「会社名・事業内容・従業員数・雇用形態（正社員）」，下分 `【担当業務】` 与 `【実績・取り組み】`；
  4. **活かせる経験・知識・技術**：按业务/技术技能分组；
  5. **資格・語学**；
  6. **自己PR**：1–2 个聚焦「课题发现 → 改善（KAIZEN）→ 团队贡献」的短段落，保持谦逊、严谨、可验证的敬语/书面客观文风。
- **日期统一**：全篇统一使用西历（如 `2022年4月 ～ 現在`），严禁西历与令和和历混用。

---

## 4. 海外留学申请 Master (`global-overseas-study`)

- **纸张与照片**：美/英/港/新商科与工科授课型硕士严格 **1 Page**、**禁用照片与年龄/性别**（`atsBlind: true`）；欧陆/研究型硕士允许 **2 Pages**。
- **模块顺序**：Header → **Education**（GPA + 百分制换算、Ranking、Relevant Quantitative/Core Coursework、IELTS/TOEFL/GRE/GMAT 高分）→ **Research & Academic Projects** → **Professional Internships** → **Leadership & Volunteering** → **Honors & Skills**。
- **核心策略**：所有项目与实习描述围绕**目标学位项目所看重的学术基础与职业目标闭环**展开，与 SOP/PS 保持事实与数据 100% 一致。
