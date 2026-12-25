# Playbook 05 · 申博与科研学术 CV（读博申请 · 教职 / 博后 / 基金学术 CV）

> 适用场景：`academic-phd-apply` | `academic-cv`
> **铁律**：Academic CV ≠ 求职 Resume！学术 CV 追求**学术规范性、可核验完整性与独立研究证据**，**不强压 1 页**，严禁商业营销口吻。

---

## 1. 申博申请 vs 科研学术 CV 差异矩阵

| 维度 | 申博 / 读博申请 (`academic-phd-apply`) | 教职 / 博后 / 基金学术 CV (`academic-cv`) |
|---|---|---|
| **典型场景** | 国内「申请-考核制」/ 直博 / 海外 PhD（美/欧/港/新/澳） | 高校教职 (AP/Tenure-Track)、博士后、青基/博后面上基金、职称评定 |
| **页数标准** | **2–3 页**（内容驱动，严禁为凑 1 页删论文与科研细节） | **不限页（典型 3–6 页）**，完整记录全周期学术履历 |
| **照片与隐私** | 国内申请-考核可选证件照；**海外 PhD 严禁照片、年龄、性别、婚姻、政治面貌**（`atsBlind: true`） | **严禁照片与个人敏感隐私**（国际学术标准 `atsBlind: true`） |
| **视觉版式** | 经典单栏学术排版（LaTeX 质感：衬线/学术无衬线 + 黑白/极克制深蓝），严禁花哨色块与技能进度条 | 经典单栏学术 CV，严格控制分页不出现孤立小节标题（`resume_inspect` 检查每页断点） |
| **必备学术链接** | Google Scholar / ORCID / GitHub / Personal Homepage | Google Scholar / ORCID / DBLP / Lab Homepage / arXiv |

---

## 2. 标准模块顺序（国际 & 国内双兼容）

### A. 申博申请 (`academic-phd-apply`)
1. **Header**：Full Name · Target PhD Program / Current Affiliation · Email · Google Scholar · GitHub · Homepage
2. **Research Interests**：3–5 个精准细分研究方向（与目标导师近期论文高度呼应）
3. **Education**：倒序列出硕士、本科（含 GPA、排名、**学位论文题目 Thesis Title 与导师 Advisor**）
4. **Publications & Preprints**（单独成章，核心竞争力！见下文标准引用格式）
5. **Research Experience**：按课题倒序，标清导师/实验室、研究目标、**独立设计与攻关的方法论**、实验结论与产出
6. **Selected Honors, Scholarships & Grants**
7. **Teaching Experience & Academic Service**（助教 TA、会议审稿 Sub-reviewer、开源社区维护）
8. **Technical & Experimental Skills**（编程语言、框架、湿实验/精密仪器、数学/统计工具）

### B. 教职 / 博后 / 基金学术 CV (`academic-cv`)
1. **Header & Academic Identifiers** (ORCID, Google Scholar, Citations/h-index if strong)
2. **Academic Appointments & Education**（Postdoc / Visiting Scholar / PhD / MS / BS）
3. **Research Grants & Funding**（**项目名称 + 资助机构 + 项目编号 + 角色 PI/Co-PI/核心成员 + 资助金额与起止年份**）
4. **Peer-Reviewed Publications**（严格分小类编号：`Journal Articles` / `Conference Proceedings` / `Preprints & Working Papers` / `Patents & Books`）
5. **Invited Talks, Seminars & Conference Presentations**
6. **Teaching & Student Mentoring**（独立授课课程号、指导本科/硕士生人数及去向）
7. **Professional & Academic Service**（Area Chair / PC Member / Journal Reviewer — 列出顶刊顶会名）
8. **Honors & Awards**

---

## 3. 论文与成果标准排版规范（CVMD 1.0）

- **必须加粗本人姓名**，并用 `*` 注明共同一作（Equal contribution）、`†` 注明通讯作者（Corresponding author）；
- **显性标注含金量指标**：CCF-A / SCI Q1 / IF / Oral / Spotlight / Best Paper Candidate / Accepted / Under Review；
- **规范示例**：
  - `[J1]` **Y. Zhang***, L. Wang, H. Chen†. *"Sparse Attention Routing for Long-Context Reasoning."* **IEEE TPAMI** (SCI Q1, IF 20.8), 2025. [[PDF](https://...)] [[Code](https://...)]
  - `[C1]` **Y. Zhang**, M. Li. *"Zero-Shot Layout Alignment."* **CVPR 2025** (CCF-A, Oral, Top 0.8%), pp. 1024–1034.
- **真实性铁律**：绝不虚标作者顺位、绝不把 `Submitted` 写成 `Accepted`、绝不编造论文标题或影响因子。

---

## 4. 视觉与排版验收要点
- 推荐模板：英文学术搜 `fg_01_ivy_classic` / `fg_03_academic_serif`；中文申请-考核搜 `学术 科研`。
- 正文字号 `12.5px–13.5px`，行距 `1.45–1.55`，正文开启两端对齐（`justify: true`）提升论文列表与科研段落的出版级整洁度。
- 多页输出时务必调用 `resume_inspect`，确认无孤立章节标题挂在页底、无页眉/页脚错位。
