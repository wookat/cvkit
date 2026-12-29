// cvkit 前后端共享 Zod 校验契约（100% 覆盖全部 API 写入口与枚举边界）
import { z } from 'zod'
import { DEFAULT_TEMPLATE_ID, TEMPLATE_LANG_CODES, TEMPLATE_REGION_CODES } from './templateCatalogMeta'

export const SECTION_KEYS = [
  'education',
  'work',
  'internship',
  'research',
  'project',
  'award',
  'skill',
  'selfeval',
  'other',
] as const

export const VARIANT_KINDS = ['origin', 'branch'] as const
export const RESUME_ORIGIN_KINDS = ['standalone', 'master_derived'] as const
export const MASTER_ACTIVITY_ACTORS = ['user', 'web_agent', 'mcp_agent'] as const

export const PROGRESS_STAGES = [
  '已投递',
  '筛选中',
  '笔试',
  '一面',
  '二面',
  '三面',
  'Offer',
  '流程终止',
] as const

export const AI_ACTIONS = [
  'perf',
  'polish_block',
  'expand_star',
  'quantify',
  'shorten',
  'translate_inline',
  'custom_inline',
  'tailor_jd_block',
  'draft_from_notes',
  'restructure_cvmd',
  'gen',
  'proof',
  'score',
  'translate',
  'fill',
  'edit',
  'fix',
  'condense',
] as const

export const MAX_PHOTO_CHARS = 512_000

export const SectionEnum = z.enum(SECTION_KEYS)
export const VariantKindEnum = z.enum(VARIANT_KINDS)
export const ResumeOriginKindEnum = z.enum(RESUME_ORIGIN_KINDS)
export const MasterActivityActorEnum = z.enum(MASTER_ACTIVITY_ACTORS)
export const ProgressStageEnum = z.enum(PROGRESS_STAGES)
export const AiActionEnum = z.enum(AI_ACTIONS)

const SafeLinkSchema = z
  .string()
  .trim()
  .max(500)
  .refine(v => v === '' || /^https?:\/\//i.test(v), '链接必须以 http:// 或 https:// 开头')

// ---- Master & Items & Variants ----
export const MasterNameSchema = z.object({
  name: z.string().trim().min(1, '请输入母库名称').max(80).default('我的大简历'),
  defaultTemplateId: z.string().trim().max(64).optional(),
  headerMd: z.string().max(12_000).optional(),
  defaultPaperOptsJson: z.string().max(12_000).optional(),
})

export const MasterPatchSchema = z
  .object({
    name: z.string().trim().min(1, '请输入母库名称').max(80).optional(),
    defaultTemplateId: z.string().trim().min(1).max(64).optional(),
    headerMd: z.string().max(12_000).optional(),
    defaultPaperOptsJson: z.string().max(12_000).optional(),
  })
  .refine(
    v =>
      v.name !== undefined ||
      v.defaultTemplateId !== undefined ||
      v.headerMd !== undefined ||
      v.defaultPaperOptsJson !== undefined,
    '请至少提供一个需要更新的母库字段',
  )

export const MasterCloneSchema = z.object({
  name: z.string().trim().min(1, '请输入新母库名称').max(80).optional(),
})

export const MasterImportSchema = z.object({
  name: z.string().trim().max(80).optional(),
  filename: z.string().trim().min(1).max(160).default('resume.txt'),
  data: z.string().min(1, '缺少文件内容').max(10_000_000, '文件过大，请控制在 6MB 以内'),
})

export const ItemCreateSchema = z.object({
  section: SectionEnum.default('other'),
  title: z.string().trim().min(1, '请输入条目标题').max(120),
  period: z.string().trim().max(80).default(''),
  unified: z.boolean().default(false),
  sort: z.number().int().min(0).max(10_000).optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
})

export const ItemPatchSchema = ItemCreateSchema.partial()

export const VariantCreateSchema = z.object({
  label: z.string().trim().min(1).max(60).default('默认'),
  kind: VariantKindEnum.optional(),
  contentMd: z.string().max(40_000),
})

export const VariantPatchSchema = VariantCreateSchema.partial()

export const MasterSnapshotSchema = z.object({
  name: z.string().trim().max(80).default('我的大简历'),
  defaultTemplateId: z.string().trim().max(64).optional(),
  headerMd: z.string().max(12_000).optional(),
  defaultPaperOptsJson: z.string().max(12_000).optional(),
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(128),
        section: SectionEnum.catch('other'),
        title: z.string().max(120),
        period: z.string().max(80).optional(),
        unified: z.boolean().optional(),
        sort: z.number().int().min(0).max(10_000).optional(),
        variants: z
          .array(
            z.object({
              id: z.string().min(1).max(128),
              label: z.string().max(60),
              kind: VariantKindEnum.optional(),
              contentMd: z.string().max(40_000),
            }),
          )
          .max(16),
      }),
    )
    .max(100),
})

export const MasterIngestNotesSchema = z.object({
  masterId: z.string().trim().max(128).optional(),
  snapshot: MasterSnapshotSchema.optional(),
  notes: z.string().trim().min(4, '请至少输入一段经历描述').max(8_000),
  targetItemId: z.string().trim().max(128).optional(),
  keepOriginNotes: z.boolean().default(true),
  dryRun: z.boolean().default(true),
  model: z.string().trim().max(64).optional(),
})

export const MasterDeriveVariantSchema = z.object({
  itemId: z.string().trim().max(128).optional(),
  sourceVariantId: z.string().trim().max(128).optional(),
  itemSnapshot: z
    .object({
      section: SectionEnum.catch('other'),
      title: z.string().trim().min(1).max(120),
      period: z.string().max(80).optional(),
      sourceLabel: z.string().max(60).optional(),
      sourceContentMd: z.string().min(1).max(40_000),
    })
    .optional(),
  targetRole: z.string().trim().min(1, '请输入目标岗位或风格侧重').max(120),
  styleHint: z.string().trim().max(400).optional(),
  label: z.string().trim().max(60).optional(),
  dryRun: z.boolean().default(false),
  model: z.string().trim().max(64).optional(),
})

export const MasterJdTailorSchema = z.object({
  mode: z.enum(['select', 'generate', 'gap']),
  masterId: z.string().trim().max(128).optional(),
  snapshot: MasterSnapshotSchema.optional(),
  jd: z.string().trim().min(1, '请填写目标岗位 JD').max(6_000),
  templateId: z.string().trim().max(64).optional(),
  title: z.string().trim().max(120).optional(),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
  includeUnified: z.boolean().default(true),
  model: z.string().trim().max(64).optional(),
})

export const MasterAgentChatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(8_000),
      }),
    )
    .min(1)
    .max(30),
  model: z.string().trim().max(64).optional(),
  masterId: z.string().trim().max(128).optional(),
  snapshot: MasterSnapshotSchema.optional(),
  locale: z.enum(['zh', 'zh-TW', 'en', 'ja', 'ko', 'de', 'fr']).optional(),
  regionCode: z.string().trim().max(16).optional(),
})

// ---- Resumes ----
export const SelectionSaveListSchema = z.array(
  z.object({
    itemId: z.string().min(1).max(128),
    variantId: z.string().min(1).max(128).nullable().optional(),
    ord: z.number().int().min(0).max(10_000),
    overrides: z.record(z.string(), z.unknown()).optional(),
  }),
).max(200)

// 仅放行白名单扩展字段，且 photo 上限与 functions/_paper.ts MAX_PHOTO_CHARS = 512_000 严格一致
export const ResumeExtrasSchema = z.strictObject({
  photo: z.string().max(MAX_PHOTO_CHARS, '照片数据不能超过 512KB').optional(),
  paper_opts: z.string().max(24_000, '排版参数过长').optional(),
  share_on: z.enum(['0', '1']).optional(),
})

// ---- AI & JD ----
export const MasterChatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(3_000),
      }),
    )
    .min(1)
    .max(40),
  locale: z.enum(['zh', 'zh-TW', 'en', 'ja', 'ko', 'de', 'fr']).optional(),
  regionCode: z.string().trim().max(16).optional(),
})

export const JdSelectSchema = z.object({
  masterId: z.string().min(1).max(128),
  jd: z.string().trim().min(1, '请填写目标岗位 JD').max(6_000),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})

export const JdGenerateSchema = z.object({
  masterId: z.string().min(1).max(128),
  jd: z.string().trim().min(1, '请填写目标岗位 JD').max(6_000),
  templateId: z.string().min(1).max(64),
  title: z.string().trim().max(120).optional(),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})

export const JdBatchSchema = z.object({
  masterId: z.string().min(1).max(128),
  templateId: z.string().min(1).max(64),
  jds: z.array(z.string().trim().min(1).max(6_000)).min(1).max(5),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})

export const JdGapSchema = z.object({
  masterId: z.string().min(1).max(128),
  jd: z.string().trim().min(1, '请填写目标岗位 JD').max(6_000),
})

export const AiRequestSchema = z.object({
  action: AiActionEnum,
  text: z.string().max(24_000).default(''),
  jd: z.string().max(4_000).optional(),
  model: z.string().trim().max(64).optional(),
  locale: z.enum(['zh', 'zh-TW', 'en', 'ja', 'ko', 'de', 'fr']).optional(),
  regionCode: z.string().trim().max(16).optional(),
})

export const AgentChatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(8_000),
      }),
    )
    .min(1)
    .max(30),
  model: z.string().trim().max(64).optional(),
  context: z.object({
    md: z.string().max(60_000).default(''),
    templateId: z.string().max(64).default(DEFAULT_TEMPLATE_ID),
    templateName: z.string().max(120).optional(),
    title: z.string().max(120).default('我的简历'),
    targetPages: z.number().int().min(1).max(10).nullable().optional(),
    opts: z.record(z.string(), z.unknown()).optional(),
    jd: z.string().max(6_000).optional(),
    locale: z.enum(['zh', 'zh-TW', 'en', 'ja', 'ko', 'de', 'fr']).optional(),
    regionCode: z.string().trim().max(16).optional(),
    hasPhoto: z.boolean().optional(),
    resumeId: z.string().max(128).optional(),
    masterId: z.string().max(128).nullable().optional(),
    scenarioId: z.string().max(64).optional(),
    personas: z.array(z.string().max(40)).max(6).optional(),
    pageMetrics: z
      .object({
        pageCount: z.number().int().min(0).max(20),
        contentHeightPx: z.number().min(0).max(50_000),
        overflowPx: z
          .number()
          .min(-50_000)
          .max(50_000)
          .transform(v => Math.max(0, v)),
        fits: z.boolean(),
        sectionHeights: z
          .array(
            z.object({
              title: z.string().max(120),
              heightPx: z
                .number()
                .min(-5_000)
                .max(20_000)
                .transform(v => Math.max(0, v)),
            }),
          )
          .max(40)
          .optional(),
      })
      .nullable()
      .optional(),
    selection: z
      .object({
        text: z.string().max(2_000),
        line: z.number().int().min(1).max(5_000).optional(),
        sectionTitle: z.string().max(120).optional(),
      })
      .nullable()
      .optional(),
    quotes: z
      .array(
        z.object({
          id: z.string().max(64),
          kind: z.enum(['text', 'region']),
          source: z.enum(['canvas', 'md', 'source', 'form']),
          text: z.string().max(2_400),
          line: z.number().int().min(1).max(5_000).optional(),
          endLine: z.number().int().min(1).max(5_000).optional(),
          sectionTitle: z.string().max(120).optional(),
          cssHint: z.string().max(1_200).optional(),
          imageDataUrl: z
            .string()
            .max(240_000)
            .refine(
              v => /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(v),
              '无效的图片数据格式',
            )
            .optional(),
        }),
      )
      .max(6)
      .optional(),
  }),
})

// ---- Workspace (Favorites, Progress, Community) ----
export const FavoriteSetSchema = z.object({
  tplId: z.string().min(1).max(64),
  on: z.boolean(),
})

export const ProgressCreateSchema = z.object({
  name: z.string().trim().max(120).default(''),
  post: z.string().trim().max(120).default(''),
  workLocation: z.string().trim().max(80).default(''),
  status: ProgressStageEnum.default('已投递'),
  channel: z.string().trim().max(80).default(''),
  link: SafeLinkSchema.default(''),
  mark: z.string().trim().max(1_000).default(''),
  resumeId: z.string().max(128).nullable().optional(),
})

export const ProgressPatchSchema = z.object({
  name: z.string().trim().max(120).optional(),
  post: z.string().trim().max(120).optional(),
  workLocation: z.string().trim().max(80).optional(),
  status: ProgressStageEnum.optional(),
  channel: z.string().trim().max(80).optional(),
  link: SafeLinkSchema.optional(),
  mark: z.string().trim().max(1_000).optional(),
  resumeId: z.string().max(128).nullable().optional(),
})

export const COMMUNITY_POST_TYPES = ['critique', 'rewrite', 'experience', 'discussion'] as const
export const COMMUNITY_TRACKS = ['', 'campus', 'tech', 'public', 'academic', 'ops-pivot', 'global'] as const
export const COMMUNITY_REPORT_TARGETS = ['post', 'comment', 'mianjing'] as const
export const COMMUNITY_REPORT_STATUSES = ['open', 'resolved', 'dismissed'] as const

export const CommunityPostTypeEnum = z.enum(COMMUNITY_POST_TYPES)
export const CommunityTrackEnum = z.enum(COMMUNITY_TRACKS)

export const CritiqueMetaSchema = z.object({
  targetRole: z.string().trim().max(80).optional(),
  yoe: z.string().trim().max(40).optional(),
  market: z.string().trim().max(40).optional(),
  funnel: z.string().trim().max(80).optional(),
})

export const PostCreateSchema = z.object({
  title: z.string().trim().min(2, '标题至少 2 个字').max(120, '标题不能超过 120 字'),
  postType: CommunityPostTypeEnum.default('experience'),
  track: CommunityTrackEnum.default(''),
  lang: z.enum(['zh', 'en', 'ja', 'ko', 'de', 'fr']).default('zh'),
  tags: z.string().trim().max(120).default(''),
  contentMd: z.string().trim().min(10, '正文至少 10 个字').max(30_000, '正文过长'),
  resumeId: z.string().trim().max(128).nullable().optional(),
  snapshotId: z.string().trim().max(128).nullable().optional(),
  critiqueMeta: CritiqueMetaSchema.optional(),
  templateId: z.string().trim().max(64).nullable().optional(),
})

export const PostPatchSchema = z
  .object({
    title: z.string().trim().min(2, '标题至少 2 个字').max(120).optional(),
    postType: CommunityPostTypeEnum.optional(),
    track: CommunityTrackEnum.optional(),
    tags: z.string().trim().max(120).optional(),
    contentMd: z.string().trim().min(10, '正文至少 10 个字').max(30_000).optional(),
    resumeId: z.string().trim().max(128).nullable().optional(),
    templateId: z.string().trim().max(64).nullable().optional(),
  })
  .refine(
    v =>
      v.title !== undefined ||
      v.postType !== undefined ||
      v.track !== undefined ||
      v.tags !== undefined ||
      v.contentMd !== undefined ||
      v.resumeId !== undefined ||
      v.templateId !== undefined,
    '请至少提供一项需要修改的内容',
  )

export const CommentCreateSchema = z.object({
  content: z.string().trim().min(1, '评论内容不能为空').max(1_000),
})

export const SNAPSHOT_REVIEW_TAGS = ['quantify', 'ai_slop', 'weak_verb', 'grill_risk', 'layout', 'other'] as const

export const SnapshotCreateSchema = z.object({
  templateId: z.string().trim().min(1).max(64).optional(),
  title: z.string().trim().max(120).optional(),
  lang: z.enum(['zh', 'en', 'ja', 'ko', 'de', 'fr']).default('zh'),
  track: CommunityTrackEnum.default('tech'),
  contentMd: z.string().max(60_000).optional(),
  paperOpts: z.record(z.string(), z.unknown()).optional(),
  anonymize: z.boolean().default(true),
  generalizeCompanies: z.boolean().default(false),
  hideAvatar: z.boolean().default(true),
  visibility: z.enum(['unlisted', 'public']).default('unlisted'),
  expiresInDays: z.number().int().min(1).max(90).nullable().optional(),
  atsSummary: z.record(z.string(), z.unknown()).optional(),
  critiqueMeta: CritiqueMetaSchema.optional(),
})

export const SnapshotPinCreateSchema = z.object({
  postId: z.string().trim().max(128).nullable().optional(),
  tag: z.enum(SNAPSHOT_REVIEW_TAGS).default('quantify'),
  lineStart: z.number().int().min(1).max(5_000).nullable().optional(),
  lineEnd: z.number().int().min(1).max(5_000).nullable().optional(),
  sectionTitle: z.string().trim().max(120).default(''),
  excerpt: z.string().trim().max(1_000).default(''),
  rect: z
    .object({
      leftPct: z.number().min(0).max(100),
      topPct: z.number().min(0).max(100),
      widthPct: z.number().min(0.5).max(100),
      heightPct: z.number().min(0.5).max(100),
    })
    .nullable()
    .optional(),
  comment: z.string().trim().min(4, '请至少填写 4 字具体修改建议').max(1_200),
  suggestedMd: z.string().trim().max(1_200).default(''),
})

export const MianjingCreateSchema = z.object({
  title: z.string().trim().min(1, '请填写面经标题').max(120),
  track: CommunityTrackEnum.default('tech'),
  lang: z.enum(['zh', 'en', 'ja', 'ko', 'de', 'fr']).default('zh'),
  roleName: z.string().trim().max(80).default(''),
  resumeClaim: z.string().trim().max(400).default(''),
  companyName: z.string().trim().max(80).default(''),
  grade: z.string().trim().max(40).default(''),
  batch: z.string().trim().max(60).default(''),
  round: z.string().trim().max(40).default(''),
  result: z.string().trim().max(40).default(''),
  school: z.string().trim().max(80).default(''),
  major: z.string().trim().max(80).default(''),
  progressId: z.string().trim().max(128).nullable().optional(),
  resumeId: z.string().trim().max(128).nullable().optional(),
  anonymous: z.boolean().default(true),
  contentMd: z.string().trim().max(20_000).default(''),
})

export const ReportCreateSchema = z.object({
  targetType: z.enum(COMMUNITY_REPORT_TARGETS),
  targetId: z.string().trim().min(1).max(128),
  reason: z.string().trim().min(2, '请简要说明举报原因').max(400),
})

export const AdminPostPatchSchema = z
  .object({
    pinned: z.boolean().optional(),
    status: z.enum(['published', 'hidden']).optional(),
    deleted: z.boolean().optional(),
  })
  .refine(v => v.pinned !== undefined || v.status !== undefined || v.deleted !== undefined, '请提供更新项')

export const AdminMianjingPatchSchema = z
  .object({
    status: z.enum(['published', 'hidden']).optional(),
    deleted: z.boolean().optional(),
  })
  .refine(v => v.status !== undefined || v.deleted !== undefined, '请提供更新项')

export const AdminReportPatchSchema = z.object({
  status: z.enum(COMMUNITY_REPORT_STATUSES),
})

// ---- Account & Admin & Export ----
export const McpTokenCreateSchema = z.object({
  name: z.string().trim().min(1).max(60).default('默认令牌'),
})

export const BetaGiftClaimSchema = z.object({
  tier: z.enum(['pro', 'max']).default('max'),
})

export const AdminUpdateUserSchema = z
  .object({
    aiCredits: z.number().int().min(0).max(100_000).optional(),
    betaGiftTier: z.enum(['free', 'pro', 'max']).nullable().optional(),
  })
  .refine(v => v.aiCredits !== undefined || v.betaGiftTier !== undefined, '请至少提供一项待修改字段')

export const TemplateSubmissionCreateSchema = z.object({
  name: z.string().trim().min(2, '模板名称至少 2 个字').max(48, '模板名称不能超过 48 字'),
  description: z.string().trim().max(300).default(''),
  baseTemplateId: z.string().trim().min(1).max(64).default(DEFAULT_TEMPLATE_ID),
  category: z.string().trim().max(40).default('通用'),
  tags: z.array(z.string().trim().min(1).max(20)).max(6).default([]),
  lang: z.enum(TEMPLATE_LANG_CODES).default('zh'),
  region: z.enum(TEMPLATE_REGION_CODES).default('cn'),
  scenarioGroup: z.string().trim().max(40).default(''),
  style: z.string().trim().max(40).default(''),
  paperSize: z.enum(['a4', 'letter']).default('a4'),
  primaryColor: z.string().trim().max(16).default('#0072E5'),
  customCss: z.string().max(3_000).default(''),
  sampleMd: z.string().trim().min(20, '示例简历内容过短').max(40_000),
  paperOptsJson: z.string().max(12_000).default('{}'),
})

export const TemplateSubmissionReviewSchema = z.object({
  status: z.enum(['approved', 'rejected', 'pending']),
  reviewNote: z.string().trim().max(300).default(''),
})

export const LiveGuidanceCreateSchema = z.object({
  kind: z.enum(['region', 'general']).default('region'),
  rect: z
    .object({
      leftPct: z.number().min(0).max(100),
      topPct: z.number().min(0).max(100),
      widthPct: z.number().min(0.5).max(100),
      heightPct: z.number().min(0.5).max(100),
    })
    .nullable()
    .optional(),
  lineStart: z.number().int().min(1).max(5_000).nullable().optional(),
  lineEnd: z.number().int().min(1).max(5_000).nullable().optional(),
  sectionTitle: z.string().trim().max(120).default(''),
  excerpt: z.string().trim().max(1_600).default(''),
  cssHint: z.string().trim().max(1_200).default(''),
  imageDataUrl: z
    .string()
    .max(220_000)
    .refine(
      v => v === '' || /^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(v),
      '无效的图片数据格式',
    )
    .default(''),
  comment: z.string().trim().min(1, '请填写具体问题或修改建议').max(1_500),
})

export const LiveGuidanceUpdateSchema = z.object({
  status: z.enum(['open', 'resolved']).optional(),
  resolutionNote: z.string().trim().max(400).optional(),
  comment: z.string().trim().min(1).max(1_500).optional(),
})

export const ActivityRevertSchema = z.object({
  mode: z.enum(['cherry-pick', 'rollback-to-before']).default('cherry-pick'),
})

export const MeasureBodySchema = z.object({
  md: z.string().max(120_000),
  templateId: z.string().min(1).max(64),
  opts: z.unknown().optional(),
  photo: z.string().max(MAX_PHOTO_CHARS).optional(),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})

export const ExportBodySchema = z.object({
  md: z.string().max(120_000),
  templateId: z.string().min(1).max(64),
  opts: z.unknown().optional(),
  photo: z.string().max(MAX_PHOTO_CHARS).optional(),
  name: z.string().max(120).optional(),
  type: z.enum(['pdf', 'png']).default('pdf'),
  targetPages: z.number().int().min(1).max(10).nullable().optional(),
})
