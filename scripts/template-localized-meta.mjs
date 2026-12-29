// Native localized display names, pure-language tags, and English descriptions for all 114 non-ZH flagship templates.
// Enforced invariant: ZERO Han chars in EN/KO/DE/FR fields; ZERO Simplified Chinese chars in JA fields.

export const LOCALIZED_META = {
  // =========================================================================
  // ENGLISH (63 templates)
  // =========================================================================
  fg_01_ivy_classic: {
    nameLocal: 'Ivy League Classic IB',
    tagsLocal: ['Investment Banking', 'US Letter', 'Strict ATS', 'Photo-Free'],
    descEn: 'Classic Wall Street & Ivy League single-column US Letter ATS resume with Deal Sheet and M&A metrics for IB, PE, and corporate finance.',
  },
  fg_02_silicon_mono: {
    nameLocal: 'Silicon Mono Software Engineer',
    tagsLocal: ['Software Engineer', 'US Letter', 'Strict ATS', 'Google XYZ'],
    descEn: 'Clean Silicon Valley single-column US Letter ATS resume for software engineers built around Google XYZ impact bullets and technical tags.',
  },
  fg_03_wallstreet_quant: {
    nameLocal: 'Wall Street Quantitative Researcher',
    tagsLocal: ['Quant Research', 'Hedge Fund', 'US Letter', 'Strict ATS'],
    descEn: 'Compact US Letter ATS resume for quantitative researchers and prop traders highlighting mathematical modeling, alpha signals, and Sharpe metrics.',
  },
  fg_04_mbb_consulting: {
    nameLocal: 'MBB Strategy Consulting',
    tagsLocal: ['Strategy Consulting', 'MBB', 'US Letter', 'Strict ATS'],
    descEn: 'McKinsey/BCG/Bain-inspired single-column US Letter consulting resume focused on commercial due diligence and quantified EBITDA impact.',
  },
  fg_05_faang_product: {
    nameLocal: 'Silicon Valley Senior Product Manager',
    tagsLocal: ['Product Manager', 'US Letter', 'Growth Metrics', 'Strict ATS'],
    descEn: 'Senior PM US Letter ATS resume tailored for tech leaders highlighting North Star metrics, AI product monetization, and cross-functional GTM.',
  },
  fg_06_london_minimal: {
    nameLocal: 'UK 2-Page Corporate CV (A4)',
    tagsLocal: ['UK 2-Page CV', 'A4 Standard', 'British English', 'Photo-Free'],
    descEn: 'Authentic 2-page British English A4 corporate CV (photo-free for UK compliance) featuring Personal Profile, quantified strategy wins, and References.',
  },
  fg_07_nordic_crisp: {
    nameLocal: 'Nordic Crisp Product Designer',
    tagsLocal: ['Product Design', 'European A4', 'Design Systems', 'Portfolio'],
    descEn: 'Scandinavian minimalist A4 English product design resume emphasizing design systems, accessibility, and multi-market European launches.',
  },
  fg_08_boardroom_vp: {
    nameLocal: 'Boardroom Executive VP (2-Page)',
    tagsLocal: ['Executive VP', '2-Page Full', 'P&L Leadership', 'US Letter'],
    descEn: 'Two-page US Letter executive resume for VP and SVP leaders detailing multi-million P&L ownership, org transformation, and board reporting.',
  },
  fg_09_staff_architect: {
    nameLocal: 'Staff Systems Architect (2-Page)',
    tagsLocal: ['Staff Architect', '2-Page Full', 'Distributed Systems', 'US Letter'],
    descEn: 'Two-page US Letter resume for Staff and Principal engineers showcasing cross-org RFCs, multi-region resilience, and cloud FinOps savings.',
  },
  fg_10_singapore_global: {
    nameLocal: 'Singapore & APAC Global Professional',
    tagsLocal: ['Singapore / APAC', 'A4 International', 'Regional Growth', 'Photo-Free'],
    descEn: 'International A4 English resume for Singapore, Hong Kong, and APAC hubs highlighting work authorization clarity and cross-market execution.',
  },
  fg_11_latex_academic: {
    nameLocal: 'LaTeX Academic CV (3-Page)',
    tagsLocal: ['Academic CV', '3-Page Full', 'LaTeX Serif', 'Faculty / Postdoc'],
    descEn: 'Classic 3-page LaTeX-inspired US Letter academic CV for faculty and postdoc candidates with numbered publications, grants, teaching, and service.',
  },
  fg_12_ai_researcher: {
    nameLocal: 'AI / ML Research Scientist (2-Page)',
    tagsLocal: ['AI Research', '2-Page Full', 'Top Venues', 'US Letter'],
    descEn: 'Two-page US Letter research resume for ML scientists and PhD applicants targeting NeurIPS/ICML labs and frontier AI research teams.',
  },
  fg_13_phd_fellowship: {
    nameLocal: 'PhD & Fellowship Application CV (2-Page)',
    tagsLocal: ['PhD Application', '2-Page Full', 'Fellowship', 'A4 Academic'],
    descEn: 'Two-page A4 academic CV for European and Commonwealth PhD and fellowship admissions featuring research interests, DOI papers, and referees.',
  },
  fg_14_clinical_medical: {
    nameLocal: 'Clinical & Biomedical Research CV (3-Page)',
    tagsLocal: ['Biomedical CV', '3-Page Full', 'Clinical Trials', 'US Letter'],
    descEn: 'Three-page US Letter academic CV for clinical researchers and biomedical scientists covering grants, clinical trials, DOI publications, and references.',
  },
  fg_15_faculty_tenure: {
    nameLocal: 'Faculty Tenure-Track Dossier (3-Page)',
    tagsLocal: ['Tenure-Track', '3-Page Full', 'Grants & Teaching', 'US Letter'],
    descEn: 'Three-page US Letter faculty dossier for assistant and associate professor reviews covering monographs, DOI articles, grants, teaching, and referees.',
  },
  fg_16_arch_portfolio: {
    nameLocal: 'Architecture & Spatial Design',
    tagsLocal: ['Architecture', 'Portfolio', 'European A4', 'Minimalist'],
    descEn: 'Minimalist A4 English resume for international architectural studios and urban designers highlighting competitions, BIM delivery, and portfolio links.',
  },
  fg_17_swiss_grid: {
    nameLocal: 'Swiss Grid Frontend Engineer',
    tagsLocal: ['Frontend Engineer', 'Swiss Minimal', 'European A4', 'Web Perf'],
    descEn: 'Swiss-grid A4 English resume for frontend engineers highlighting Core Web Vitals, accessibility standards, and component architecture.',
  },
  fg_18_atelier_rail: {
    nameLocal: 'Atelier Rail Full-Stack Engineer',
    tagsLocal: ['Full-Stack', 'Global Remote', 'Modern Rail', 'A4 International'],
    descEn: 'Clean cobalt-rail A4 English resume for full-stack engineers built for international remote and cross-border product engineering teams.',
  },
  fg_19_editorial_serif: {
    nameLocal: 'Editorial Brand Strategist',
    tagsLocal: ['Brand Strategy', 'Editorial Serif', 'Global Market', 'Creative'],
    descEn: 'Magazine-editorial A4 English resume for brand and content strategists pairing classic serif headings with restrained whitespace.',
  },
  fg_20_metro_clean: {
    nameLocal: 'Metro Cloud Infrastructure & SRE',
    tagsLocal: ['Cloud / SRE', 'US Letter', 'Strict ATS', 'Modern Ribbon'],
    descEn: 'US Letter English resume for cloud infrastructure and SRE engineers highlighting Kubernetes reliability, SLOs, and automated delivery.',
  },
  fg_21_graphite_tech: {
    nameLocal: 'Graphite Security & Infrastructure Engineer',
    tagsLocal: ['Cybersecurity', 'Graphite Header', 'US Letter', 'Strict ATS'],
    descEn: 'Dark-graphite header US Letter resume for security and systems engineers covering zero-trust architecture, penetration testing, and compliance.',
  },
  fg_22_blueprint_spec: {
    nameLocal: 'Blueprint Open-Source Maintainer',
    tagsLocal: ['Open Source', 'Blueprint Spec', 'US Letter', 'Systems Eng'],
    descEn: 'Blueprint-numbered US Letter developer resume tailored for open-source maintainers and core infrastructure engineers.',
  },
  fg_23_warm_sand: {
    nameLocal: 'Warm Gallery Growth Marketing',
    tagsLocal: ['Growth Marketing', 'Warm Gallery', 'EU / Global A4', 'DTC Brand'],
    descEn: 'Warm editorial gallery A4 English resume for growth and brand marketers emphasizing paid acquisition efficiency and LTV/CAC ratios.',
  },
  fg_24_cobalt_precision: {
    nameLocal: 'Cobalt Precision Data Scientist',
    tagsLocal: ['Data Science', 'US Letter', 'High Density', 'Strict ATS'],
    descEn: 'High-density single-page US Letter resume for North American data scientists emphasizing causal inference, experimentation, and ML impact.',
  },
  fg_53_en_ml_infra_swe: {
    nameLocal: 'ML Infrastructure & Systems SWE',
    tagsLocal: ['ML Infra', 'US Letter', 'PyTorch / CUDA', 'Strict ATS'],
    descEn: 'US Letter photo-free ATS resume for ML systems, distributed training, and GPU inference engineers.',
  },
  fg_56_en_mobile_ios_swe: {
    nameLocal: 'Senior iOS Mobile Engineer',
    tagsLocal: ['iOS / Swift', 'US Letter', 'Mobile Perf', 'Strict ATS'],
    descEn: 'US Letter English resume for senior iOS engineers focusing on SwiftUI, cold-start latency, and 99.9%+ crash-free sessions.',
  },
  fg_62_en_platform_sre: {
    nameLocal: 'Cloud Platform & SRE Engineer',
    tagsLocal: ['Platform SRE', 'Kubernetes', 'A4 International', 'SLA 99.99%'],
    descEn: 'International A4 English resume for DevOps, Kubernetes platform, and site reliability engineers.',
  },
  fg_69_en_web3_protocol: {
    nameLocal: 'Web3 & Rust Protocol Engineer',
    tagsLocal: ['Web3 / Rust', 'Smart Contracts', 'Global Remote', 'A4 Tech'],
    descEn: 'English resume for remote Web3 protocol, zero-knowledge cryptography, and Solidity security engineers.',
  },
  fg_74_en_tpm_program: {
    nameLocal: 'Technical Program Manager (TPM)',
    tagsLocal: ['Technical PM', 'US Letter', 'Cross-Org', 'Strict ATS'],
    descEn: 'US Letter English resume for Technical Program Managers leading multi-org infrastructure and platform launches.',
  },
  fg_81_en_global_supply_chain: {
    nameLocal: 'Global Supply Chain & Strategic Sourcing',
    tagsLocal: ['Supply Chain', 'S&OP / Sourcing', 'A4 International', 'Cost Down'],
    descEn: 'International A4 English resume for global procurement, manufacturing supply chain, and S&OP leaders.',
  },
  fg_95_en_pe_vc_associate: {
    nameLocal: 'Private Equity & Venture Capital Associate',
    tagsLocal: ['PE / VC', 'Deal Sheet', 'US Letter', 'Strict ATS'],
    descEn: 'US Letter Wall Street standard English resume for Private Equity and Venture Capital associates.',
  },
  fg_100_en_risk_actuary: {
    nameLocal: 'Quantitative Risk & Actuarial Analyst',
    tagsLocal: ['Risk & Actuary', 'Basel / IFRS', 'A4 International', 'Finance'],
    descEn: 'A4 European and APAC English resume for credit risk, insurance actuarial, and regulatory modeling specialists.',
  },
  fg_107_en_ux_researcher: {
    nameLocal: 'UX Researcher & Product Strategist',
    tagsLocal: ['UX Research', 'Design Strategy', 'A4 International', 'Global SaaS'],
    descEn: 'English A4 resume for UX researchers and service designers combining qualitative insights with product metrics.',
  },
  fg_114_en_apac_bd_lead: {
    nameLocal: 'APAC Enterprise Sales & BD Lead',
    tagsLocal: ['APAC Enterprise BD', 'Quota 140%', 'A4 International', 'SaaS Sales'],
    descEn: 'International A4 English resume for APAC enterprise sales and strategic partnerships leaders.',
  },
  fg_120_en_biotech_clinical: {
    nameLocal: 'Biotech Clinical Trials & Pharma',
    tagsLocal: ['Biotech / Pharma', 'Phase I–III', 'US Letter', 'FDA / GCP'],
    descEn: 'US Letter English resume for pharmaceutical clinical operations, regulatory affairs, and biostatistics roles.',
  },
  fg_128_en_mba_applicant: {
    nameLocal: 'Top MBA & MiM Admissions',
    tagsLocal: ['MBA Admissions', 'GMAT 740', 'US Letter', 'Leadership'],
    descEn: 'US Letter English resume crafted for M7, INSEAD, and LBS MBA admissions highlighting leadership and global impact.',
  },
  fg_145_en_exec_vp_prod_2p: {
    nameLocal: 'Global VP of Product (2-Page)',
    tagsLocal: ['VP Product', '2-Page US Letter', 'ARR Growth', 'Strict ATS'],
    descEn: 'Two-page US Letter executive resume for VP and CPO leaders covering global SaaS P&L, GTM, and M&A.',
  },
  fg_149_en_freelance_cto_2p: {
    nameLocal: 'Global Fractional CTO Advisor (2-Page)',
    tagsLocal: ['Fractional CTO', '2-Page A4', 'Global Remote', 'Advisory'],
    descEn: 'Two-page English advisory resume for remote fractional engineering leaders and technical consultants.',
  },
  fg_178_en_master_cs_us: {
    nameLocal: 'US MSCS Graduate Admissions',
    tagsLocal: ['US Grad School', 'MSCS Admissions', 'US Letter', 'Strict ATS'],
    descEn: 'US Letter one-page graduate admissions resume for top MSCS programs with GPA, GRE, and systems research.',
  },
  fg_179_en_master_fin_uk: {
    nameLocal: 'UK / HK / SG Master in Finance',
    tagsLocal: ['Master in Finance', 'UK / HK / SG', 'A4 Academic', 'GMAT / IELTS'],
    descEn: 'A4 classical serif admissions resume for UK, Hong Kong, and Singapore MFin and MiM programs.',
  },
  fg_180_en_master_ds_eu: {
    nameLocal: 'Global MS Data Science Admissions',
    tagsLocal: ['MS Data Science', 'Grad Admissions', 'US Letter', 'Quant Research'],
    descEn: 'Clean academic graduate application resume showcasing quantitative coursework, modeling projects, and internships.',
  },
  fg_213_en_sidebar_dark_swe: {
    nameLocal: 'Dark Sidebar Full-Stack SWE',
    tagsLocal: ['Left Sidebar', 'US Letter', 'Full-Stack SWE', 'Photo-Free'],
    descEn: 'Full-height deep navy left sidebar US Letter resume with crisp skills rail and impact-first main column.',
  },
  fg_214_en_sidebar_tint_pm: {
    nameLocal: 'Tinted Sidebar Product Lead',
    tagsLocal: ['Left Sidebar', 'Product Lead', 'EU / UK A4', 'Clean Split'],
    descEn: 'Scandinavian-inspired soft-tinted left sidebar A4 resume balancing product strategy metrics with crisp competencies.',
  },
  fg_215_en_sidebar_right_data: {
    nameLocal: 'Right Rail Data Science Lead',
    tagsLocal: ['Right Sidebar', 'Data Science', 'US Letter', 'Photo-Free'],
    descEn: 'Two-column right-rail US Letter resume putting experimentation and ML impact on the prime left and stack on the right.',
  },
  fg_216_en_banner_split_exec: {
    nameLocal: 'Banner Split VP & Director',
    tagsLocal: ['Banner + Split', 'VP / Director', 'US Letter', 'Executive'],
    descEn: 'Full-bleed dark executive header banner paired with a 65/35 asymmetric two-column body for senior P&L leaders.',
  },
  fg_217_en_banner_split_eng: {
    nameLocal: 'Banner Split Staff Engineering Lead',
    tagsLocal: ['Banner + Split', 'Staff Engineer', 'A4 Global', 'Cloud Arch'],
    descEn: 'Commanding slate-blue top banner with asymmetric two-column split body for global engineering leads and principal architects.',
  },
  fg_218_en_swiss_marginalia_uk: {
    nameLocal: 'Swiss Marginalia Grid (UK / EU)',
    tagsLocal: ['Swiss Grid', 'Marginalia', 'UK / EU A4', 'Minimalist'],
    descEn: 'Authentic Swiss International Style two-column marginalia layout with uppercase left section labels and razor-sharp alignment.',
  },
  fg_219_en_editorial_creative: {
    nameLocal: 'Editorial Magazine Creative Director',
    tagsLocal: ['Editorial Split', 'Creative Dir', 'Serif Masthead', 'A4 Global'],
    descEn: 'Warm ivory asymmetric editorial spread crafted for brand directors, creative strategists, and editorial designers.',
  },
  fg_220_en_timeline_consulting: {
    nameLocal: 'Timeline Rail Climate Tech Strategy',
    tagsLocal: ['Timeline Rail', 'Climate Strategy', 'Energy Transition', 'US Letter'],
    descEn: 'Structured chronological timeline spine crafted for climate-tech, grid decarbonization, and energy-transition strategy consultants.',
  },
  fg_221_en_bento_startup: {
    nameLocal: 'Bento Card Startup Engineer',
    tagsLocal: ['Bento Cards', 'Startup SWE', 'US Letter', 'Modern Grid'],
    descEn: 'Clean modular card resume with subtle bordered panels and side-by-side bottom bento cards for fast-moving startup roles.',
  },
  fg_222_en_sidebar_dark_uk_ux: {
    nameLocal: 'Dark Sidebar UK / EU UX Design Lead',
    tagsLocal: ['Dark Sidebar', 'UX Design Lead', 'UK A4', 'Photo-Free'],
    descEn: 'Deep emerald-slate left sidebar UK/EU A4 resume (photo-free for UK compliance) with research toolkit rail and WCAG AA metrics.',
  },
  fg_250_en_qiufeng_creative_pm: {
    nameLocal: 'Dark Banner Clean Split PM',
    tagsLocal: ['Dark Banner', 'Clean 62/38 Split', 'US Letter', 'Photo-Free'],
    descEn: 'Full-bleed deep navy top banner over a crisp borderless 62/38 white split with hairline divider and underline skill tags.',
  },
  fg_251_en_halftone_marketing: {
    nameLocal: 'Half-Tone Warm Sand Marketing Lead',
    tagsLocal: ['Half-Tone Top', 'Warm Sand', 'Brand & Growth', 'EU A4'],
    descEn: 'Signature warm-sand upper block framing portrait, lead summary, and core skills above a stark white career section.',
  },
  fg_252_en_authority_framed_fin: {
    nameLocal: 'Framed Architectural Finance Director',
    tagsLocal: ['Framed Page', 'Swiss Grid', 'London Finance', 'A4 Minimal'],
    descEn: 'Crisp 1.5px architectural outer page frame paired with bold uppercase masthead and disciplined Swiss marginalia.',
  },
  fg_253_en_industrial_nameplate: {
    nameLocal: 'Boxed Nameplate Cream-Rail Ops Lead',
    tagsLocal: ['Nameplate Box', 'Cream Sidebar', 'Core Skills', 'US Letter'],
    descEn: 'Centered thick-bordered nameplate above a warm cream left info and structured skills rail paired with clean white experience.',
  },
  fg_254_en_dark_right_elegant: {
    nameLocal: 'Deep Navy Right Sidebar Senior SWE',
    tagsLocal: ['Dark Right Rail', 'Senior SWE', 'US Letter', 'Photo-Free'],
    descEn: 'High-contrast crisp white left impact column balanced by a full-height deep navy right rail with structured skills and credentials.',
  },
  fg_255_en_diagonal_coral_pm: {
    nameLocal: 'Diagonal Wedge Product Manager (EU)',
    tagsLocal: ['Diagonal Wedge', 'Circular Photo', 'EU A4', 'Product Lead'],
    descEn: 'Modern European layout with a sharp diagonal navy corner wedge framing a white-ringed circular portrait and soft slate rail.',
  },
  fg_256_en_date_left_flow: {
    nameLocal: 'Left-Date Shaded Band Engineering Lead',
    tagsLocal: ['Left-Date Column', 'Shaded Headers', 'US Letter', 'ATS-Friendly'],
    descEn: 'Clean 20/80 left-date timeline layout with soft mist top banner, centered shaded section bars, and evidence-backed skill groupings.',
  },
  fg_257_en_double_rule_exec: {
    nameLocal: 'Double-Rule Ivory Executive',
    tagsLocal: ['Double Rules', 'Warm Ivory', 'Executive Serif', 'US Letter'],
    descEn: 'Timeless warm-ivory editorial stationery with centered serif masthead, double-ruled section bands, and refined executive density.',
  },
  fg_266_en_jakes_latex_swe: {
    nameLocal: "Jake's Resume LaTeX SWE (US Letter)",
    tagsLocal: ["Jake's Resume", 'LaTeX SWE', 'US Letter', 'Strict ATS'],
    descEn: "Authentic Jake's Resume LaTeX single-column US Letter SWE template: zero icons, zero photo, strict ATS parsing, Education + Experience + Projects + Skills.",
  },
  fg_267_en_newgrad_swe_us: {
    nameLocal: 'US / Canada New Grad & SWE Intern',
    tagsLocal: ['New Grad SWE', 'US / CA Intern', 'US Letter', 'Strict ATS'],
    descEn: 'Authentic US/Canada New Grad and SWE Intern US Letter resume tailored for 0–1 YoE CS students with verifiable internship and project impact.',
  },
  fg_268_en_au_corporate_2p: {
    nameLocal: 'Australia 2-Page Corporate CV (A4)',
    tagsLocal: ['Australia CV', '2-Page A4', 'Business Analyst', 'Photo-Free'],
    descEn: 'Authentic Australian 2-page A4 corporate CV in Australian English for Senior Business Analysts and PMs with full work rights and referees.',
  },
  fg_269_en_readcv_product: {
    nameLocal: 'Read.cv Linear Product Designer',
    tagsLocal: ['Read.cv Style', 'Product Designer', 'US Letter', 'Strict ATS'],
    descEn: 'Read.cv-inspired ultra-clean linear ATS resume for Staff Product Designers and Design Engineers with quiet typography and zero photo.',
  },

  // =========================================================================
  // JAPANESE (17 templates — pure Japanese nameLocal & tagsLocal, ZERO Simplified CN)
  // =========================================================================
  fg_181_ja_shokumu_swe: {
    nameLocal: 'ITバックエンド職務経歴書（2ページ・無写真）',
    tagsLocal: ['職務経歴書', '2ページ', 'ITバックエンド', 'A4標準'],
    descEn: 'Two-page photo-free Japanese reverse-chronological Shokumu-keirekisho for backend engineers with summary, skills matrix, and self-PR.',
  },
  fg_182_ja_shokumu_pm: {
    nameLocal: 'プロダクトマネージャー職務経歴書（2ページ）',
    tagsLocal: ['職務経歴書', 'プロダクトPdM', '2ページ', 'SaaS'],
    descEn: 'Two-page photo-free Japanese Shokumu-keirekisho for B2B SaaS and web Product Managers emphasizing KPI impact and cross-team leadership.',
  },
  fg_183_ja_shokumu_shosha: {
    nameLocal: '総合商社・法人営業 職務経歴書（2ページ）',
    tagsLocal: ['職務経歴書', '法人営業', '総合商社', '2ページ'],
    descEn: 'Two-page Japanese Shokumu-keirekisho for trading company and enterprise sales professionals detailing account scale and quota attainment.',
  },
  fg_184_ja_shokumu_mfg: {
    nameLocal: '自動車・機械設計 職務経歴書（2ページ）',
    tagsLocal: ['職務経歴書', '機械設計', '製造・自動車', 'KAIZEN'],
    descEn: 'Two-page Japanese Shokumu-keirekisho for automotive and precision machinery engineers covering CAD/CAE, mass-production ramp, and Kaizen.',
  },
  fg_185_ja_shokumu_finance: {
    nameLocal: '金融・経理財務 職務経歴書（2ページ）',
    tagsLocal: ['職務経歴書', '経理・財務', '2ページ', '簿記・TOEIC'],
    descEn: 'Two-page Japanese Shokumu-keirekisho for finance, accounting, and advisory specialists covering IFRS, budgeting, and audit readiness.',
  },
  fg_186_ja_shokumu_bridge: {
    nameLocal: 'ブリッジSE（BrSE）職務経歴書（2ページ）',
    tagsLocal: ['職務経歴書', 'ブリッジSE', 'JLPT N1', '要件定義'],
    descEn: 'Two-page Japanese Shokumu-keirekisho for Bridge SEs detailing client requirements definition, offshore coordination, and acceptance quality.',
  },
  fg_187_ja_rirekisho_shinsotsu: {
    nameLocal: '新卒採用 標準履歴書（厚生労働省様式例準拠）',
    tagsLocal: ['履歴書', '新卒採用', '厚労省様式準拠', 'A4 1ページ'],
    descEn: 'One-page MHLW-compliant Japanese Rirekisho for new graduates covering ascending education history, qualifications, motivation, and preferences.',
  },
  fg_188_ja_rirekisho_tenshoku: {
    nameLocal: '中途転職 標準履歴書（厚生労働省様式例準拠）',
    tagsLocal: ['履歴書', '中途転職', '厚労省様式準拠', 'A4 1ページ'],
    descEn: 'One-page MHLW-compliant Japanese Rirekisho for mid-career transfers designed to pair cleanly with a two-page Shokumu-keirekisho.',
  },
  fg_223_ja_rirekisho_jis_grad: {
    nameLocal: '厚労省様式 罫線グリッド新卒履歴書',
    tagsLocal: ['厚労省様式準拠', '罫線グリッド', '新卒採用', '証明写真枠'],
    descEn: 'Authentic boxed-grid MHLW Japanese Rirekisho for new graduates with photo frame, chronological education table, and motivation section.',
  },
  fg_224_ja_rirekisho_jis_mid: {
    nameLocal: '厚労省様式 罫線グリッド中途履歴書',
    tagsLocal: ['厚労省様式準拠', '罫線グリッド', '中途転職', '証明写真枠'],
    descEn: 'Submission-ready boxed-grid MHLW Japanese Rirekisho for mid-career candidates with work history, licenses, and candidate preference fields.',
  },
  fg_225_ja_rirekisho_jis_it: {
    nameLocal: '厚労省様式 IT技術職 罫線履歴書',
    tagsLocal: ['厚労省様式準拠', 'IT技術職', '罫線グリッド', '資格テーブル'],
    descEn: 'Boxed-grid MHLW Japanese Rirekisho tailored for SIer and product-company IT engineers highlighting certifications and technical strengths.',
  },
  fg_226_ja_sidebar_modern_ux: {
    nameLocal: 'モダン左サイドバー UI/UXデザイナー',
    tagsLocal: ['2カラム左帯', 'UI/UXデザイン', 'Web・IT業界', 'A4 1ページ'],
    descEn: 'Modern two-column left-sidebar Japanese summary resume favored by Tokyo web startups and digital product design studios.',
  },
  fg_227_ja_banner_split_gaishi: {
    nameLocal: '外資系バナー分割 エンジニアリングマネージャー',
    tagsLocal: ['外資系IT', 'バナー2段構成', 'EM・マネジメント', 'A4 1ページ'],
    descEn: 'Modern top-banner two-column Japanese resume for Gaishi IT and global engineering managers highlighting English fluency and org impact.',
  },
  fg_228_ja_timeline_consultant: {
    nameLocal: 'タイムライン構成 戦略コンサルタント',
    tagsLocal: ['タイムライン', '戦略コンサル', '経営戦略', 'A4 1ページ'],
    descEn: 'Chronological timeline-rail Japanese resume for strategy consultants and corporate planning leads visualizing career progression.',
  },
  fg_262_ja_date_left_modern: {
    nameLocal: '左日付レイアウト ITモダン職務サマリー',
    tagsLocal: ['左日付レイアウト', 'IT転職', 'モダン履歴', 'A4 1ページ'],
    descEn: 'Clean 20/80 left-date Japanese one-page resume with shaded section headers tailored for modern web and international tech firms.',
  },
  fg_263_ja_double_rule_exec: {
    nameLocal: '二重罫線アイボリー エグゼクティブ職務要約',
    tagsLocal: ['二重罫線', 'エグゼクティブ', '経営管理', 'A4 1ページ'],
    descEn: 'Refined warm-ivory double-ruled Japanese resume for finance directors, corporate strategy leads, and executive managers.',
  },
  fg_270_ja_github_shokumu: {
    nameLocal: 'GitHub・Zenn連携 シニアバックエンド／SRE職務経歴書',
    tagsLocal: ['職務経歴書', '無写真準拠', 'GitHub・Zenn', 'SRE・バックエンド'],
    descEn: 'Photo-free 2-page GitHub/Markdown-style Japanese Shokumu-keirekisho for senior backend and SRE engineers with Zenn/Qiita links and tenure matrix.',
  },

  // =========================================================================
  // KOREAN (13 templates — pure Korean nameLocal & tagsLocal, ZERO Hanja/Chinese)
  // =========================================================================
  fg_189_ko_backend_swe: {
    nameLocal: '백엔드 소프트웨어 엔지니어 이력서 (무사진)',
    tagsLocal: ['백엔드 개발', '블라인드 무사진', 'Spring·Kafka', 'A4 1페이지'],
    descEn: 'Photo-free blind-hiring Korean backend engineer resume modeled on Pangyo/Wanted standards with problem-decision-impact bullets.',
  },
  fg_190_ko_game_client: {
    nameLocal: '게임 클라이언트 개발자 이력서 (Unity / UE5)',
    tagsLocal: ['게임 클라이언트', 'Unity·UE5', '성능 최적화', 'A4 1페이지'],
    descEn: 'Korean game client developer resume tailored for major Korean game studios highlighting rendering optimization and combat frameworks.',
  },
  fg_191_ko_semiconductor: {
    nameLocal: '반도체 공정·소자 엔지니어 이력서',
    tagsLocal: ['반도체 공정', '수율 개선', '엔지니어', 'A4 1페이지'],
    descEn: 'Korean semiconductor and display process engineer resume highlighting yield improvement, lithography, and reliability validation.',
  },
  fg_192_ko_product_growth: {
    nameLocal: '프로덕트 매니저·그로스 기획 이력서',
    tagsLocal: ['프로덕트 매니저', '서비스 기획', '그로스 지표', 'A4 1페이지'],
    descEn: 'Metrics-driven Korean resume for platform and commerce Product Managers and Product Owners focusing on funnel growth.',
  },
  fg_193_ko_brand_marketing: {
    nameLocal: '글로벌 브랜드·뷰티 마케터 이력서',
    tagsLocal: ['브랜드 마케팅', 'K-뷰티·소비재', '에디토리얼', 'A4 1페이지'],
    descEn: 'Refined editorial Korean resume for global beauty and consumer brand marketers highlighting campaign ROAS and market share.',
  },
  fg_194_ko_global_biz: {
    nameLocal: '글로벌 사업개발 경력기술서 (2페이지)',
    tagsLocal: ['경력기술서', '글로벌 사업개발', '2페이지', 'A4 표준'],
    descEn: 'Two-page Korean career description for senior cross-border business development and enterprise alliance leads.',
  },
  fg_229_ko_profile_table_swe: {
    nameLocal: '표준 테이블형 풀스택 개발자 이력서',
    tagsLocal: ['테이블형 이력서', '풀스택 개발', '증명사진형', 'A4 1페이지'],
    descEn: 'Korean enterprise-standard table-header resume with left portrait and core competency summary for full-stack engineers.',
  },
  fg_230_ko_profile_table_corp: {
    nameLocal: '표준 테이블형 경영기획·재무전략 이력서',
    tagsLocal: ['테이블형 이력서', '경영기획', '재무전략', 'A4 1페이지'],
    descEn: 'Structured Korean table-format resume tailored for corporate planning, strategy, and financial analysis applications.',
  },
  fg_231_ko_profile_table_grad: {
    nameLocal: '표준 테이블형 신입 공채 이력서',
    tagsLocal: ['신입 공채', '테이블형 이력서', '인턴·신입', 'A4 1페이지'],
    descEn: 'Traditional Korean table-format resume for new graduate open recruitment and internships covering GPA, languages, and certificates.',
  },
  fg_232_ko_sidebar_right_design: {
    nameLocal: '우측 사이드바 UX 프로덕트 디자이너 (무사진)',
    tagsLocal: ['우측 사이드바', '프로덕트 디자인', '블라인드 무사진', 'UX·UI'],
    descEn: 'Photo-free two-column Korean product designer resume pairing left-side case-study impact with a clean right-side toolkit rail.',
  },
  fg_264_ko_industrial_nameplate: {
    nameLocal: '네임플레이트 크림 사이드바 서비스 기획 이력서',
    tagsLocal: ['네임플레이트', '크림 사이드바', '서비스 기획', 'A4 1페이지'],
    descEn: 'Centered nameplate Korean commerce PM resume combining a warm cream left competency rail with clean metrics-driven experience.',
  },
  fg_265_ko_authority_framed_swe: {
    nameLocal: '프레임 스위스 그리드 시니어 개발자 이력서 (무사진)',
    tagsLocal: ['프레임 레이아웃', '스위스 그리드', '백엔드 시니어', '블라인드 무사진'],
    descEn: 'Photo-free 1.5px architectural framed Swiss-grid Korean resume crafted for senior backend and distributed systems engineers.',
  },
  fg_271_ko_pangyo_career_2p: {
    nameLocal: '판교·원티드 2페이지 STAR 경력기술서 (무사진)',
    tagsLocal: ['경력기술서', '판교 IT 2페이지', '블라인드 무사진', 'STAR 구조'],
    descEn: 'Photo-free 2-page Korean STAR career description tailored for Pangyo tech and Wanted hiring with Problem-Decision-Outcome structure.',
  },

  // =========================================================================
  // GERMAN (11 templates — pure German nameLocal & tagsLocal, ZERO Chinese)
  // =========================================================================
  fg_195_de_automotive_eng: {
    nameLocal: 'Lebenslauf Automobil- & Maschinenbau (DIN A4)',
    tagsLocal: ['Lebenslauf', 'Maschinenbau', 'Automobil', 'DIN A4'],
    descEn: 'Reverse-chronological German DIN A4 Lebenslauf tailored for automotive, powertrain, and mechanical engineers.',
  },
  fg_196_de_software_eng: {
    nameLocal: 'IT-Lebenslauf Software- & Cloud-Entwicklung',
    tagsLocal: ['IT-Lebenslauf', 'Softwareentwicklung', 'Cloud / KI', 'DIN A4'],
    descEn: 'Structured German DIN A4 Lebenslauf for backend, cloud platform, and AI software engineers.',
  },
  fg_197_de_master_study: {
    nameLocal: 'Akademischer Lebenslauf Masterstudium (TU9)',
    tagsLocal: ['Masterstudium', 'TU9-Bewerbung', 'Akademisch', 'DIN A4'],
    descEn: 'Academic German Lebenslauf tailored for TU9, RWTH, and TUM master program applications without unnecessary clutter.',
  },
  fg_233_de_lebenslauf_it: {
    nameLocal: 'DIN-Raster Lebenslauf Cloud- & Backend-Architekt',
    tagsLocal: ['DIN-Lebenslauf', 'Cloud-Architektur', 'Linke Rubrikspalte', 'DIN A4'],
    descEn: 'Classic-modern German DIN A4 tabular Lebenslauf with left section column for cloud and backend architects.',
  },
  fg_234_de_lebenslauf_fin: {
    nameLocal: 'DIN-Raster Lebenslauf Finance & Controlling',
    tagsLocal: ['DIN-Lebenslauf', 'Finance & Audit', 'Controlling', 'DIN A4'],
    descEn: 'Structured German DIN A4 Lebenslauf for corporate controlling, external audit, and M&A advisory specialists.',
  },
  fg_235_de_lebenslauf_eng: {
    nameLocal: 'DIN-Raster Lebenslauf Industrie- & Automatisierungstechnik',
    tagsLocal: ['DIN-Lebenslauf', 'Automatisierung', 'DACH-Industrie', 'DIN A4'],
    descEn: 'Structured DIN A4 Lebenslauf for automation, energy systems, and production engineers across the DACH region.',
  },
  fg_236_de_swiss_grid_pm: {
    nameLocal: 'Schweizer Raster Lebenslauf Produktmanagement',
    tagsLocal: ['Swiss Grid', 'DACH Produkt', 'Marginalspalte', 'DIN A4'],
    descEn: 'Swiss typographic grid Lebenslauf for DACH product managers pairing clean left marginalia with concise KPIs.',
  },
  fg_258_de_diagonal_lebenslauf: {
    nameLocal: 'Moderner Lebenslauf mit Diagonal-Akzent',
    tagsLocal: ['Diagonal-Akzent', 'Lebenslauf', 'CEFR-Sprachen', 'DIN A4'],
    descEn: 'Modern German Lebenslauf featuring a crisp diagonal corner accent, circular photo frame, and structured CEFR language levels.',
  },
  fg_259_de_date_left_modern: {
    nameLocal: 'Tabellarischer Lebenslauf (Linke Datumsspalte)',
    tagsLocal: ['Linke Datumsspalte', 'DIN A4', 'Lebenslauf', 'Unterschriftszeile'],
    descEn: 'Clean German 20/80 left-date Lebenslauf with light-gray section bands, CEFR language levels, and city/date signature line.',
  },
  fg_272_de_lebenslauf_2p: {
    nameLocal: 'Tabellarischer Senior-Lebenslauf (2 Seiten DIN A4)',
    tagsLocal: ['Tabellarischer Lebenslauf', '2-Seiter DIN A4', 'XING / CEFR', 'Unterschriftszeile'],
    descEn: 'Authentic 2-page German senior Lebenslauf with left date column, CEFR language levels, XING/LinkedIn links, and signature block.',
  },
  fg_273_de_swiss_cv: {
    nameLocal: 'Schweizer Lebenslauf (2 Seiten · Zürich)',
    tagsLocal: ['Schweizer Lebenslauf', 'Zürich / DACH', 'Bewilligung B', 'Referenzen'],
    descEn: 'Authentic 2-page Swiss German CV written in Schweizer Hochdeutsch (consistent ss) with Kurzprofil, Bewilligung B, and Referenzen.',
  },

  // =========================================================================
  // FRENCH (10 templates — pure French nameLocal & tagsLocal, ZERO Chinese)
  // =========================================================================
  fg_198_fr_luxury_brand: {
    nameLocal: 'CV Luxe & Stratégie de Marque (A4)',
    tagsLocal: ['Marketing Luxe', 'Éditorial Serif', 'Retail Global', 'Format A4'],
    descEn: 'Elegant French A4 CV tailored for luxury maisons, strategic brand marketing, and international retail roles.',
  },
  fg_199_fr_finance_audit: {
    nameLocal: 'CV Finance, Audit & Conseil en Stratégie',
    tagsLocal: ['Audit & M&A', 'Grande École', 'ATS Strict', 'Format A4'],
    descEn: 'Structured French A4 CV designed for investment banking, transaction audit, and strategy consulting roles.',
  },
  fg_200_fr_ingenieur_data: {
    nameLocal: 'CV Ingénieur Data & Intelligence Artificielle',
    tagsLocal: ['Ingénieur IA', 'Data & Cloud', 'ATS Strict', 'Format A4'],
    descEn: 'Modern French A4 CV for Data, Machine Learning, and Cloud engineers targeting international tech teams.',
  },
  fg_237_fr_cv_moderne_tech: {
    nameLocal: 'CV Moderne Colonne Latérale — Développeur Full-Stack',
    tagsLocal: ['CV Moderne', 'Colonne Latérale', 'Full-Stack', 'Niveaux CECRL'],
    descEn: 'Contemporary French deep-navy left-sidebar CV with circular portrait, CECRL language levels, and quantified engineering impact.',
  },
  fg_238_fr_cv_moderne_mkt: {
    nameLocal: 'CV Moderne Colonne Latérale — Marketing & Marque',
    tagsLocal: ['CV Moderne', 'Colonne Latérale', 'Marketing Digital', 'Format A4'],
    descEn: 'Burgundy-accent French left-sidebar CV tailored for digital marketing, brand growth, and retail managers.',
  },
  fg_239_fr_cv_moderne_fin: {
    nameLocal: 'CV Moderne Colonne Latérale — Finance & Conseil',
    tagsLocal: ['CV Moderne', 'Colonne Latérale', 'Finance / M&A', 'Format A4'],
    descEn: 'Refined forest-green French left-sidebar CV suited for corporate finance, advisory, and Paris financial firms.',
  },
  fg_240_fr_editorial_design: {
    nameLocal: 'CV Éditorial Direction Artistique & Design',
    tagsLocal: ['CV Éditorial', 'Direction Art.', 'Accroche & Savoir-être', 'Format A4'],
    descEn: 'Parisian two-column editorial CV with Accroche, Savoir-être, Centres d’intérêt, and quantified results for art directors.',
  },
  fg_260_fr_halftone_creative: {
    nameLocal: 'CV Bicolore Sable & Blanc — Marketing Créatif',
    tagsLocal: ['CV Bicolore', 'Sable & Blanc', 'Marketing', 'Format A4'],
    descEn: 'Two-tone warm-sand French CV highlighting executive summary, core skills, and quantified growth campaigns.',
  },
  fg_261_fr_dark_right_conseil: {
    nameLocal: 'CV Colonne Droite Bleu Nuit — Conseil en Stratégie',
    tagsLocal: ['Colonne Droite', 'Conseil', 'CECRL', 'Savoir-être'],
    descEn: 'Deep-navy right-rail French consulting CV featuring Accroche, Savoir-être, CECRL levels, Centres d’intérêt, and quantified results.',
  },
  fg_274_fr_alternance_stage: {
    nameLocal: 'CV Alternance & Stage Data / Produit (Bac+4/5)',
    tagsLocal: ['CV Alternance', "Contrat d'apprentissage", 'Permis B', 'Niveaux CECRL'],
    descEn: 'French A4 CV crafted for Alternance and Stage applicants (Bac+4/5) with explicit school/company rhythm, Permis B, Savoir-être, and CECRL.',
  },
}
