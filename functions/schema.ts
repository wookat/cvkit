// Drizzle schema — cvkit 全量活跃表（对齐 migrations/0015~0025）
import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core'

export const masterResume = sqliteTable('master_resume', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  name: text('name').notNull().default('我的大简历'),
  defaultTemplateId: text('default_template_id').notNull().default('plain'),
  headerMd: text('header_md').notNull().default(''),
  defaultPaperOptsJson: text('default_paper_opts_json').notNull().default('{}'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const resumeItem = sqliteTable('resume_item', {
  id: text('id').primaryKey(),
  masterId: text('master_id').notNull(),
  section: text('section').notNull(),
  title: text('title').notNull(),
  period: text('period').notNull().default(''),
  unified: integer('unified').notNull().default(0),
  sort: integer('sort').notNull().default(0),
  metaJson: text('meta_json').notNull().default('{}'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const itemVariant = sqliteTable('item_variant', {
  id: text('id').primaryKey(),
  itemId: text('item_id').notNull(),
  label: text('label').notNull().default('默认'),
  kind: text('kind').notNull().default('branch'),
  contentMd: text('content_md').notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull().default(0),
})

export const masterActivity = sqliteTable('master_activity', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  masterId: text('master_id').notNull(),
  userId: text('user_id').notNull(),
  actor: text('actor').notNull().default('user'),
  action: text('action').notNull(),
  targetItemId: text('target_item_id'),
  targetVariantId: text('target_variant_id'),
  targetResumeId: text('target_resume_id'),
  summary: text('summary').notNull().default(''),
  detailJson: text('detail_json').notNull().default('{}'),
  createdAt: integer('created_at').notNull(),
})

export const resume = sqliteTable('resume', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  masterId: text('master_id'),
  originKind: text('origin_kind').notNull().default('standalone'),
  templateId: text('template_id').notNull(),
  title: text('title').notNull().default(''),
  targetJd: text('target_jd').notNull().default(''),
  contentMd: text('content_md').notNull().default(''),
  targetPages: integer('target_pages'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const resumeSelection = sqliteTable('resume_selection', {
  resumeId: text('resume_id').notNull(),
  itemId: text('item_id').notNull(),
  variantId: text('variant_id'),
  ord: integer('ord').notNull().default(0),
  overridesJson: text('overrides_json').notNull().default('{}'),
}, t => [primaryKey({ columns: [t.resumeId, t.itemId] })])

export const resumeExtra = sqliteTable('resume_extra', {
  resumeId: text('resume_id').notNull(),
  fieldKey: text('field_key').notNull(),
  valueMd: text('value_md').notNull().default(''),
}, t => [primaryKey({ columns: [t.resumeId, t.fieldKey] })])

export const resumeVersion = sqliteTable('resume_version', {
  id: text('id').primaryKey(),
  resumeId: text('resume_id').notNull(),
  contentMd: text('content_md').notNull(),
  createdAt: integer('created_at').notNull(),
})

export const resumeActivity = sqliteTable('resume_activity', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  resumeId: text('resume_id').notNull(),
  actor: text('actor').notNull().default('agent'),
  action: text('action').notNull(),
  summary: text('summary').notNull().default(''),
  changedLinesJson: text('changed_lines_json').notNull().default('[]'),
  beforeStateJson: text('before_state_json').notNull().default(''),
  afterStateJson: text('after_state_json').notNull().default(''),
  revertedAt: integer('reverted_at'),
  revertedByActivityId: integer('reverted_by_activity_id'),
  createdAt: integer('created_at').notNull(),
})

export const resumeLiveGuidance = sqliteTable('resume_live_guidance', {
  id: text('id').primaryKey(),
  resumeId: text('resume_id').notNull(),
  userId: text('user_id').notNull(),
  kind: text('kind').notNull().default('region'),
  rectJson: text('rect_json').notNull().default(''),
  lineStart: integer('line_start'),
  lineEnd: integer('line_end'),
  sectionTitle: text('section_title').notNull().default(''),
  excerpt: text('excerpt').notNull().default(''),
  cssHint: text('css_hint').notNull().default(''),
  imageDataUrl: text('image_data_url').notNull().default(''),
  comment: text('comment').notNull(),
  status: text('status').notNull().default('open'),
  resolutionNote: text('resolution_note').notNull().default(''),
  createdAt: integer('created_at').notNull(),
  resolvedAt: integer('resolved_at'),
})

export const userState = sqliteTable('user_state', {
  userId: text('user_id').primaryKey(),
  email: text('email').notNull().default(''),
  name: text('name').notNull().default(''),
  aiCredits: integer('ai_credits').notNull().default(10),
  cachedTier: text('cached_tier').notNull().default('free'),
  cachedTierExpiresAt: integer('cached_tier_expires_at'),
  betaGiftTier: text('beta_gift_tier'),
  betaGiftExpiresAt: integer('beta_gift_expires_at'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const mcpTokens = sqliteTable('mcp_tokens', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  tokenPrefix: text('token_prefix').notNull(),
  tokenHash: text('token_hash').notNull(),
  lastUsedAt: integer('last_used_at'),
  createdAt: integer('created_at').notNull(),
})

export const userCheckins = sqliteTable('user_checkins', {
  userId: text('user_id').notNull(),
  day: text('day').notNull(),
  createdAt: integer('created_at').notNull(),
}, t => [primaryKey({ columns: [t.userId, t.day] })])

export const userFavorites = sqliteTable('user_favorites', {
  userId: text('user_id').notNull(),
  tplId: text('tpl_id').notNull(),
  createdAt: integer('created_at').notNull(),
}, t => [primaryKey({ columns: [t.userId, t.tplId] })])

export const jobProgress = sqliteTable('job_progress', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  name: text('name').notNull().default(''),
  post: text('post').notNull().default(''),
  workLocation: text('work_location').notNull().default(''),
  status: text('status').notNull().default('已投递'),
  channel: text('channel').notNull().default(''),
  link: text('link').notNull().default(''),
  mark: text('mark').notNull().default(''),
  resumeId: text('resume_id'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const jobProgressEvents = sqliteTable('job_progress_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  progressId: text('progress_id').notNull(),
  status: text('status').notNull(),
  time: integer('time').notNull(),
})

export const posts = sqliteTable('posts', {
  id: text('_id').primaryKey(),
  userId: text('user_id').notNull().default(''),
  title: text('title').notNull(),
  cover: text('cover').default(''),
  postType: text('post_type').notNull().default('experience'),
  track: text('track').notNull().default(''),
  lang: text('lang').notNull().default('zh'),
  category: text('category').default(''),
  tags: text('tags').default(''),
  summary: text('summary').default(''),
  contentMd: text('content_md').default(''),
  author: text('author').default(''),
  resumeId: text('resume_id'),
  snapshotId: text('snapshot_id'),
  critiqueMetaJson: text('critique_meta_json').notNull().default('{}'),
  templateId: text('template_id'),
  status: text('status').default('published'),
  deleted: integer('deleted').notNull().default(0),
  pinned: integer('pinned').notNull().default(0),
  viewCount: integer('view_count').notNull().default(0),
  publishTime: integer('publish_time').default(0),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const postComments = sqliteTable('post_comments', {
  id: text('id').primaryKey(),
  postId: text('post_id').notNull(),
  userId: text('user_id').notNull(),
  authorName: text('author_name').notNull().default(''),
  content: text('content').notNull(),
  createdAt: integer('created_at').notNull(),
})

export const postReactions = sqliteTable('post_reactions', {
  userId: text('user_id').notNull(),
  postId: text('post_id').notNull(),
  kind: text('kind').notNull().default('like'),
  createdAt: integer('created_at').notNull(),
}, t => [primaryKey({ columns: [t.userId, t.postId, t.kind] })])

export const mianjingEntries = sqliteTable('mianjing_entries', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  title: text('title').notNull(),
  track: text('track').notNull().default('tech'),
  lang: text('lang').notNull().default('zh'),
  roleName: text('role_name').notNull().default(''),
  resumeClaim: text('resume_claim').notNull().default(''),
  companyName: text('company_name').notNull().default(''),
  grade: text('grade').notNull().default(''),
  batch: text('batch').notNull().default(''),
  round: text('round').notNull().default(''),
  result: text('result').notNull().default(''),
  school: text('school').notNull().default(''),
  major: text('major').notNull().default(''),
  progressId: text('progress_id'),
  resumeId: text('resume_id'),
  anonymous: integer('anonymous').notNull().default(1),
  contentMd: text('content_md').notNull().default(''),
  status: text('status').notNull().default('published'),
  deleted: integer('deleted').notNull().default(0),
  createdAt: integer('created_at').notNull(),
})

export const resumePublicSnapshots = sqliteTable('resume_public_snapshots', {
  id: text('id').primaryKey(),
  resumeId: text('resume_id'),
  userId: text('user_id').notNull(),
  templateId: text('template_id').notNull(),
  title: text('title').notNull().default(''),
  lang: text('lang').notNull().default('zh'),
  track: text('track').notNull().default('tech'),
  contentMd: text('content_md').notNull(),
  paperOptsJson: text('paper_opts_json').notNull().default('{}'),
  anonymizeMode: text('anonymize_mode').notNull().default('standard'),
  visibility: text('visibility').notNull().default('unlisted'),
  coverUrl: text('cover_url').notNull().default(''),
  atsSummaryJson: text('ats_summary_json').notNull().default('{}'),
  critiqueMetaJson: text('critique_meta_json').notNull().default('{}'),
  expiresAt: integer('expires_at'),
  createdAt: integer('created_at').notNull(),
})

export const snapshotReviewPins = sqliteTable('snapshot_review_pins', {
  id: text('id').primaryKey(),
  snapshotId: text('snapshot_id').notNull(),
  postId: text('post_id'),
  authorId: text('author_id').notNull(),
  authorName: text('author_name').notNull().default(''),
  authorRole: text('author_role').notNull().default('peer'),
  tag: text('tag').notNull().default('quantify'),
  lineStart: integer('line_start'),
  lineEnd: integer('line_end'),
  sectionTitle: text('section_title').notNull().default(''),
  excerpt: text('excerpt').notNull().default(''),
  rectJson: text('rect_json').notNull().default(''),
  comment: text('comment').notNull(),
  suggestedMd: text('suggested_md').notNull().default(''),
  upvotes: integer('upvotes').notNull().default(0),
  adopted: integer('adopted').notNull().default(0),
  adoptedGuidanceId: text('adopted_guidance_id'),
  adoptedAt: integer('adopted_at'),
  createdAt: integer('created_at').notNull(),
})

export const userNotifications = sqliteTable('user_notifications', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  kind: text('kind').notNull(),
  title: text('title').notNull(),
  body: text('body').notNull().default(''),
  linkUrl: text('link_url').notNull().default(''),
  readAt: integer('read_at'),
  createdAt: integer('created_at').notNull(),
})

export const contentReports = sqliteTable('content_reports', {
  id: text('id').primaryKey(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').notNull(),
  reporterId: text('reporter_id').notNull(),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('open'),
  createdAt: integer('created_at').notNull(),
})

export const opsEvents = sqliteTable('ops_events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  kind: text('kind').notNull(),
  detail: text('detail').default(''),
  username: text('username').default(''),
  createdAt: integer('created_at').notNull(),
})

export const communityTemplates = sqliteTable('community_templates', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  baseTemplateId: text('base_template_id').notNull().default('fg_26_cn_tech_senior'),
  authorId: text('author_id').notNull(),
  authorName: text('author_name').notNull().default(''),
  category: text('category').notNull().default('通用'),
  tagsJson: text('tags_json').notNull().default('[]'),
  lang: text('lang').notNull().default('zh'),
  region: text('region').notNull().default('cn'),
  scenarioGroup: text('scenario_group').notNull().default(''),
  style: text('style').notNull().default(''),
  paperSize: text('paper_size').notNull().default('a4'),
  primaryColor: text('primary_color').notNull().default('#0072E5'),
  customCss: text('custom_css').notNull().default(''),
  sampleMd: text('sample_md').notNull().default(''),
  paperOptsJson: text('paper_opts_json').notNull().default('{}'),
  status: text('status').notNull().default('pending'),
  reviewNote: text('review_note').notNull().default(''),
  usesCount: integer('uses_count').notNull().default(0),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
})

export const templateStats = sqliteTable('template_stats', {
  templateId: text('template_id').primaryKey(),
  usesCount: integer('uses_count').notNull().default(0),
  favCount: integer('fav_count').notNull().default(0),
  updatedAt: integer('updated_at').notNull().default(0),
})

export const templateDailyStats = sqliteTable('template_daily_stats', {
  templateId: text('template_id').notNull(),
  day: text('day').notNull(),
  uses: integer('uses').notNull().default(0),
}, t => [primaryKey({ columns: [t.templateId, t.day] })])
