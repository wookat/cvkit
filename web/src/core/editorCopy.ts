// 全站简历编辑器、排版属性检查器、画布工具栏、ATS 体检、AI Agent、BYOK 与版本历史 7 语种文案单一事实源
// TypeScript 编译期 + Vitest 单测强制 7 语种 100% 键完备
import type { Locale } from './i18n'

export interface EditorLocaleCopy {
  toolbar: {
    toggleLeftExpand: string
    toggleLeftCollapse: string
    toggleRightExpand: string
    toggleRightCollapse: string
    saveShortcutTitle: string
    editModeAria: string
    insertTooltip: string
    snippetSection: string
    snippetLayout: string
    undo: string
    redo: string
    historyTooltip: string
    closeLayoutPanel: string
    aiOpenTooltip: string
    moreToolsLabel: string
    hide: string
    on: string
    off: string
    versionHistory: string
    copyLiveLink: string
    syncingCloud: string
    submitTemplate: string
    docsGuide: string
    defaultTitle: string
  }
  tabs: {
    style: string
    ats: string
    ai: string
    master: string
    outline: string
  }
  canvas: {
    pagesCount: string
    usedPct: string
    overflowLabel: string
    selectRegionForAgent: string
    cancelSelectRegion: string
    viewPaged: string
    viewContinuous: string
    viewInfinite: string
    zoomIn: string
    zoomOut: string
    zoomAuto: string
    addModule: string
    moveUp: string
    moveDown: string
    deleteModule: string
    addColumn: string
    removeColumn: string
    colDistTitle: string
    alignLeft: string
    alignCenter: string
    alignRight: string
    alignJustify: string
    bold: string
    italic: string
    inlineCode: string
    highlight: string
    askAiSelection: string
    addComment: string
    styleLoadError: string
  }
  form: {
    replacePhoto: string
    uploadPhoto: string
    removePhoto: string
    linkOptional: string
    inlineImagesTitle: string
    inlineImagesHint: string
    insertImage: string
    colSingle: string
    colTwo: string
    aiPolish: string
    aiPolishing: string
    aiFromNotes: string
    aiNotesPlaceholder: string
    aiNotesGenerate: string
    aiAskSection: string
    reviewComment: string
    addModuleBtn: string
    addModuleTitle: string
    addModuleHint: string
    customModulePlaceholder: string
    customModuleCreate: string
    groupExperience: string
    groupSupplemental: string
    collapse: string
    expand: string
    duplicateEntry: string
    deleteEntry: string
    moveUp: string
    moveDown: string
    addSummary: string
    summaryPlaceholder: string
    badgePlaceholder: string
    bulletPlaceholder: string
    itemKeyPlaceholder: string
    itemValPlaceholder: string
    textSectionPlaceholder: string
    switchToCanvasHint: string
    needContentToPolish: string
    polishNoSuggestion: string
  }
  inspector: {
    heading: string
    reset: string
    resetConfirm: string
    resetConfirmTitle: string
    templateLabel: string
    changeTemplate: string
    typographyHeading: string
    fontSize: string
    lineHeight: string
    fontFamily: string
    defaultLabel: string
    letterSpacing: string
    paragraphGap: string
    moduleGap: string
    marginY: string
    marginX: string
    justifyBody: string
    fineTuneElements: string
    accentColor: string
    avatarAndImages: string
    replacePhoto: string
    uploadPhoto: string
    hide: string
    show: string
    remove: string
    resetPosition: string
    shapeCircle: string
    shapeRound: string
    shapeSquare: string
    avatarWidth: string
    borderWidth: string
    borderColor: string
    borderNone: string
    shadow: string
    shadowNone: string
    shadowSoft: string
    shadowStrong: string
    layer: string
    layerInline: string
    layerFloating: string
    layerWatermark: string
    opacity: string
    imageWidth: string
    insertImage: string
    inlineImagesCount: string
    editWatermark: string
    doneWatermark: string
    pageControl: string
    autoPages: string
    fitToPages: string
    paperAndIntl: string
    paperSize: string
    atsBlindTitle: string
    atsBlindDesc: string
    customCss: string
    customCssEdit: string
    customCssActive: string
    swatches: readonly string[]
    borderColors: readonly string[]
  }
  ats: {
    fixWithAi: string
    weaveKeywordsBtn: string
    showPlainText: string
    hidePlainText: string
  }
  agent: {
    ariaLabel: string
    title: string
    liveBadge: string
    dockBack: string
    popoutWide: string
    newChat: string
    close: string
    cloudAgent: string
    localAgent: string
    devicesOnline: string
    localDraftHint: string
    syncCloudBtn: string
    selectDevice: string
    connectedDevice: string
    modeReadOnly: string
    modeSandbox: string
    localTitle: string
    tokenReady: string
    localDesc: string
    mintingToken: string
    copiedInstall: string
    copyInstallBtn: string
    launchCursor: string
    launchVsCode: string
    copiedBridge: string
    copyBridgeBtn: string
    copiedPrompt: string
    copyPromptBtn: string
    localFooterNote: string
    manageTokens: string
    byokActiveTitle: string
    byokBadgePrefix: string
    byokBtn: string
    byokBtnTitle: string
    byokFreeQuota: string
    proUnlimited: string
    creditsLeft: string
    guestRemaining: string
    guestFreeCta: string
    guestTooltip: string
    loginForProModel: string
    engineSuffix: string
    aiEngine: string
    playbookAria: string
    playbookPlaceholder: string
    personaAdd: string
    personaCount: string
    emptyTitle: string
    emptyDesc: string
    inputPlaceholder: string
    send: string
    stop: string
    viewDiff: string
    hideDiff: string
    revertTurn: string
    reverted: string
    runningSteps: string
    doneSteps: string
    pendingCommentsTitle: string
    applyAllComments: string
    clearComments: string
    jdToggle: string
    jdActive: string
    jdPlaceholder: string
    copyReply: string
    copiedReply: string
  }
  byok: {
    title: string
    dialogTitle: string
    dialogDesc: string
    activePrefix: string
    offLabel: string
    enableSwitch: string
    desc: string
    providerPreset: string
    baseUrlLabel: string
    modelLabel: string
    apiKeyLabel: string
    show: string
    hide: string
    privacyNote: string
    clearBtn: string
    testBtn: string
    saveBtn: string
    errInvalidConfig: string
    errEnableIncomplete: string
    testOk: string
    testPassToast: string
    testFailToast: string
    savedEnabledToast: string
    savedDisabledToast: string
    clearedToast: string
  }
  modals: {
    elementMatrixTitle: string
    elementMatrixDesc: string
    marginTop: string
    marginBottom: string
    fontSize: string
    letterSpacing: string
    resetAll: string
    done: string
    customCssTitle: string
    customCssDesc: string
    customCssApply: string
    customCssClear: string
    historyTitle: string
    historyDescLocal: string
    historyDescCloud: string
    historyEmpty: string
    historyRestore: string
    historyCurrent: string
    saveToMasterTitle: string
    saveToMasterBtn: string
    cancel: string
    confirm: string
  }
}

const ZH: EditorLocaleCopy = {
  toolbar: {
    toggleLeftExpand: '展开大纲与母库面板',
    toggleLeftCollapse: '收起大纲与母库面板',
    toggleRightExpand: '展开右侧工作坞（样式 / ATS / AI）',
    toggleRightCollapse: '收起右侧工作坞（样式 / ATS / AI）',
    saveShortcutTitle: '按 Ctrl/Cmd + S 立即保存',
    editModeAria: '简历编辑模式',
    insertTooltip: '一键在当前行下方插入实习/项目/教育/多栏对齐行/表格/分割线',
    snippetSection: '经历',
    snippetLayout: '排版',
    undo: '撤回',
    redo: '回放',
    historyTooltip: '版本快照与时间轴回放',
    closeLayoutPanel: '关闭排版面板',
    aiOpenTooltip: '打开 AI 简历 Agent（快捷键 Ctrl+I）',
    moreToolsLabel: '更多工作区工具',
    hide: '收起',
    on: '已开',
    off: '已关',
    versionHistory: '版本历史快照',
    copyLiveLink: '复制 Agent 实时观摩链接',
    syncingCloud: '正在同步云端…',
    submitTemplate: '投稿为官方模板',
    docsGuide: 'CVMD 语法与 Agent 指南',
    defaultTitle: '我的简历',
  },
  tabs: {
    style: '样式',
    ats: '投递体检',
    ai: 'AI 助手',
    master: '大简历母库',
    outline: '大纲',
  },
  canvas: {
    pagesCount: '{cur}/{total} 页',
    usedPct: '已用 {pct}%',
    overflowLabel: '超 {px}px',
    selectRegionForAgent: '框选指给 Agent',
    cancelSelectRegion: '取消框选',
    viewPaged: '固定分页',
    viewContinuous: '连续拼接',
    viewInfinite: '无限高度',
    zoomIn: '放大',
    zoomOut: '缩小',
    zoomAuto: '自适应',
    addModule: '加模块',
    moveUp: '上移',
    moveDown: '下移',
    deleteModule: '删除模块',
    addColumn: '加一列',
    removeColumn: '删此列',
    colDistTitle: '列宽比例与对齐',
    alignLeft: '左对齐',
    alignCenter: '居中',
    alignRight: '右对齐',
    alignJustify: '两端对齐',
    bold: '加粗',
    italic: '斜体',
    inlineCode: '技能胶囊',
    highlight: '高亮',
    askAiSelection: '发给 AI 改写',
    addComment: '加批注',
    styleLoadError: '样式加载失败，请重试',
  },
  form: {
    replacePhoto: '更换照片',
    uploadPhoto: '上传照片',
    removePhoto: '移除照片',
    linkOptional: '链接（选填）',
    inlineImagesTitle: '正文插图与水印',
    inlineImagesHint: '支持插入作品截图、校徽或透明底水印，并在此直接调节像素宽高、对齐与层级。',
    insertImage: '插入图片',
    colSingle: '单列',
    colTwo: '两列',
    aiPolish: 'AI 润色',
    aiPolishing: '润色中…',
    aiFromNotes: '口语生成',
    aiNotesPlaceholder: '用大白话粘贴或口述这段经历做的事情、难点和大致结果，AI 自动整理成专业 STAR 要点…',
    aiNotesGenerate: 'AI 生成要点',
    aiAskSection: '让 AI 改此块',
    reviewComment: '加批注',
    addModuleBtn: '+ 加模块',
    addModuleTitle: '添加简历模块',
    addModuleHint: '按需添加教育、项目、科研、证书等标准模块',
    customModulePlaceholder: '输入自定义模块标题…',
    customModuleCreate: '创建模块',
    groupExperience: '经历与实践',
    groupSupplemental: '技能与补充',
    collapse: '收起',
    expand: '展开',
    duplicateEntry: '复制这段',
    deleteEntry: '删除这段',
    moveUp: '上移',
    moveDown: '下移',
    addSummary: '添加简短说明',
    summaryPlaceholder: '一句话概括背景、团队规模或业务体量…',
    badgePlaceholder: '添加标签（回车）',
    bulletPlaceholder: '用「动词 + 行动 + 量化结果」描述一项核心成果…',
    itemKeyPlaceholder: '分类（如：核心技术）',
    itemValPlaceholder: '具体内容…',
    textSectionPlaceholder: '用 2–3 句话凝练你的核心优势与代表成果…',
    switchToCanvasHint: '切到画布直改可直接微调任意行',
    needContentToPolish: '请先填写一点内容再让 AI 润色',
    polishNoSuggestion: '未返回有效建议，请重试',
  },
  inspector: {
    heading: '版面与样式属性',
    reset: '重置',
    resetConfirm: '确认恢复当前模板的默认字号、间距、配色与自定义样式？',
    resetConfirmTitle: '重置排版样式',
    templateLabel: '模板',
    changeTemplate: '更换模板 →',
    typographyHeading: '字号与间距',
    fontSize: '字号',
    lineHeight: '行距',
    fontFamily: '字体',
    defaultLabel: '默认',
    letterSpacing: '字间距',
    paragraphGap: '段落间距',
    moduleGap: '模块间距',
    marginY: '上下页边距',
    marginX: '左右页边距',
    justifyBody: '正文段落两端对齐',
    fineTuneElements: '微调元素间距与字距',
    accentColor: '主题色',
    avatarAndImages: '头像与图片',
    replacePhoto: '更换照片',
    uploadPhoto: '上传照片',
    hide: '隐藏',
    show: '显示',
    remove: '移除',
    resetPosition: '重置位置',
    shapeCircle: '圆形',
    shapeRound: '圆角',
    shapeSquare: '方形',
    avatarWidth: '头像宽度',
    borderWidth: '边框粗细',
    borderColor: '边框色',
    borderNone: '无',
    shadow: '阴影',
    shadowNone: '无',
    shadowSoft: '柔和',
    shadowStrong: '立体',
    layer: '图层位置',
    layerInline: '正文流',
    layerFloating: '自由浮动',
    layerWatermark: '底层水印',
    opacity: '不透明度',
    imageWidth: '图片宽度',
    insertImage: '插入图片',
    inlineImagesCount: '正文插图 ({count})',
    editWatermark: '调节水印位置',
    doneWatermark: '完成水印调节',
    pageControl: '目标页数控制',
    autoPages: '自适应',
    fitToPages: '一键压至 {pages} 页',
    paperAndIntl: '纸张与国际规范',
    paperSize: '纸张尺寸',
    atsBlindTitle: '无照片 ATS 模式',
    atsBlindDesc: '隐藏头像与敏感字段，适配欧美/外企 ATS 规范',
    customCss: '自定义 CSS',
    customCssEdit: '编辑自定义 CSS',
    customCssActive: '已启用',
    swatches: ['晴空蓝', '深石板墨', '靛青蓝', '青翠绿', '珊瑚橙', '松石青', '深钴蓝', '石板灰'],
    borderColors: ['主题色', '纯白', '浅雾灰', '石板墨'],
  },
  ats: {
    fixWithAi: '让 AI Agent 一键修复体检问题',
    weaveKeywordsBtn: '让 AI 融入缺失关键词（{count} 个）',
    showPlainText: '展开查看纯文本顺序',
    hidePlainText: '收起纯文本顺序',
  },
  agent: {
    ariaLabel: 'AI 简历 Agent 工作台',
    title: 'AI 简历 Agent',
    liveBadge: '直控画布',
    dockBack: '停靠回右侧栏',
    popoutWide: '浮动宽屏查看表格与 Diff',
    newChat: '开启新对话',
    close: '关闭 AI Agent',
    cloudAgent: '云端 Agent',
    localAgent: '本地 Agent',
    devicesOnline: '{count} 台本机设备在线',
    localDraftHint: '本地草稿需同步上云，本机 Agent 才能实时改画布',
    syncCloudBtn: '一键上云',
    selectDevice: '选择本机桥接设备',
    connectedDevice: '已连接：{name} · {runner}',
    modeReadOnly: '只读目录',
    modeSandbox: 'MCP 沙箱',
    localTitle: '一句话零成本接入本机 Agent',
    tokenReady: '令牌已就绪 ({prefix}…)',
    localDesc: '自动签发真实令牌，无需手动填配置！粘贴到 Codex / Claude Code / Antigravity / Cursor 即可直控画布：',
    mintingToken: '正在自动签发真实令牌…',
    copiedInstall: '已复制！直接发给 Codex / Claude / Cursor',
    copyInstallBtn: '推荐 · 复制一句话自动安装（免终端）',
    launchCursor: '一键唤起 Cursor',
    launchVsCode: '一键唤起 VS Code',
    copiedBridge: '已复制命令',
    copyBridgeBtn: '1 行命令启 Bridge',
    copiedPrompt: '已复制指令',
    copyPromptBtn: '一句话改当前简历',
    localFooterNote: '支持自动识别 claude / codex / opencode',
    manageTokens: '令牌管理 →',
    byokActiveTitle: '当前使用浏览器本地自接模型（点击修改或关闭）',
    byokBadgePrefix: '自接：',
    byokBtn: '自接模型',
    byokBtnTitle: '接入你自己的 OpenAI / DeepSeek / OpenRouter / Gemini 密钥',
    byokFreeQuota: '免扣额度',
    proUnlimited: 'Pro 无限次',
    creditsLeft: '余 {count} 次',
    guestRemaining: '免登录余 {count}/5 次',
    guestFreeCta: '免登录免费用 · 登录领 10 次',
    guestTooltip: '未登录每日免费体验 5 次，登录立领 10 次',
    loginForProModel: '登录账号后可切换旗舰 Pro 模型',
    engineSuffix: '引擎',
    aiEngine: 'AI 引擎',
    playbookAria: '选择简历专业场景 Playbook',
    playbookPlaceholder: '通用场景（选择对应求职 Playbook）',
    personaAdd: '+ 人群',
    personaCount: '人群 +{count}',
    emptyTitle: '随时告诉 Agent 你想怎么改这份简历',
    emptyDesc: '支持精准局部改写、按 JD 定制、一键控页、换模板皮肤与视觉看图精修，每步改动可对比 Diff 并一键撤销。',
    inputPlaceholder: '输入修改指令，或粘贴岗位 JD…（Enter 发送，Shift+Enter 换行）',
    send: '发送',
    stop: '停止',
    viewDiff: '查看改写对比',
    hideDiff: '收起对比',
    revertTurn: '撤销本轮改动',
    reverted: '已撤销',
    runningSteps: '正在执行 {count} 步操作…',
    doneSteps: '已完成 {count} 步操作',
    pendingCommentsTitle: '待落实批注（{count} 条）',
    applyAllComments: '一键落实全部批注',
    clearComments: '清空',
    jdToggle: '目标 JD',
    jdActive: '已贴 JD',
    jdPlaceholder: '粘贴目标岗位 JD，AI 将自动对照定制表达…',
    copyReply: '复制回复',
    copiedReply: '已复制',
  },
  byok: {
    title: '接入自己的 AI 模型（BYOK）',
    dialogTitle: '自接 AI 模型配置（BYOK）',
    dialogDesc: '配置你自己的 OpenAI 兼容模型密钥，仅保存在当前浏览器本地，免扣平台额度。',
    activePrefix: '已生效 · ',
    offLabel: '未启用（使用平台默认）',
    enableSwitch: '启用自接模型',
    desc: '无需登录即可配置 DeepSeek / 硅基流动 / OpenAI / OpenRouter / Gemini 等任意兼容 HTTPS 端点；启用后网页简历 Agent、大简历 Agent 与口语整理全部走你的自有额度，不扣平台次数。',
    providerPreset: '选择服务商预设',
    baseUrlLabel: 'API Base URL（仅公网 HTTPS）',
    modelLabel: '模型名称（Model ID）',
    apiKeyLabel: 'API Key（仅保存在当前浏览器本地）',
    show: '查看',
    hide: '隐藏',
    privacyNote: '安全声明：你的 API Key 仅存储在当前浏览器 localStorage，绝不写入 NoteCV 数据库或日志；请求时仅通过 HTTPS 加密头临时透传至目标模型服务商。',
    clearBtn: '清除本地密钥',
    testBtn: '测试连通性',
    saveBtn: '保存本地配置',
    errInvalidConfig: '请填写合法的公网 HTTPS Base URL、API Key 与模型名称',
    errEnableIncomplete: '启用自接模型前，请填写完整的 HTTPS Base URL、API Key 与模型名称',
    testOk: '连通成功：{model}（耗时 {ms}ms）',
    testPassToast: '自接模型 {model} 测试通过',
    testFailToast: '测试失败：{msg}',
    savedEnabledToast: '已启用自接模型：{model}',
    savedDisabledToast: '已保存配置（当前未启用）',
    clearedToast: '已清除本地保存的 API Key 与自接模型配置',
  },
  modals: {
    elementMatrixTitle: '精细调整元素间距与字距',
    elementMatrixDesc: '按标题、小节、正文与列表分别微调，右侧纸面实时生效。',
    marginTop: '上边距',
    marginBottom: '下边距',
    fontSize: '字号',
    letterSpacing: '字间距',
    resetAll: '全部重置',
    done: '完成',
    customCssTitle: '自定义简历样式（CSS）',
    customCssDesc: '所有选择器会自动限定在简历纸张作用域内，绝不影响编辑器界面。',
    customCssApply: '应用样式',
    customCssClear: '清空自定义 CSS',
    historyTitle: '版本快照与回放',
    historyDescLocal: '本地自动保留最近快照，支持单步撤回、时间轴回放与随时恢复。',
    historyDescCloud: '云端自动保留最近版本快照，随时对比与一键回退。',
    historyEmpty: '暂无历史版本快照，编辑保存后将自动记录。',
    historyRestore: '恢复此版本',
    historyCurrent: '当前版本',
    saveToMasterTitle: '沉淀到大简历母库',
    saveToMasterBtn: '存入母库',
    cancel: '取消',
    confirm: '确认',
  },
}

const EN: EditorLocaleCopy = {
  toolbar: {
    toggleLeftExpand: 'Show outline & Master CV panel',
    toggleLeftCollapse: 'Hide outline & Master CV panel',
    toggleRightExpand: 'Show right dock (Style / ATS / AI)',
    toggleRightCollapse: 'Hide right dock (Style / ATS / AI)',
    saveShortcutTitle: 'Press Ctrl/Cmd + S to save immediately',
    editModeAria: 'Resume editing mode',
    insertTooltip: 'Insert experience, project, education, multi-column row, table, or divider',
    snippetSection: 'Section',
    snippetLayout: 'Layout',
    undo: 'Undo',
    redo: 'Redo',
    historyTooltip: 'Version Snapshots & Playback',
    closeLayoutPanel: 'Close layout panel',
    aiOpenTooltip: 'Open AI Resume Agent (Ctrl+I)',
    moreToolsLabel: 'More workspace tools',
    hide: 'Hide',
    on: 'On',
    off: 'Off',
    versionHistory: 'Version History',
    copyLiveLink: 'Copy Live Watch Link',
    syncingCloud: 'Syncing to cloud…',
    submitTemplate: 'Submit Custom Template',
    docsGuide: 'CVMD & Agent Guide',
    defaultTitle: 'My Resume',
  },
  tabs: {
    style: 'Style',
    ats: 'ATS Check',
    ai: 'AI Agent',
    master: 'Master CV',
    outline: 'Outline',
  },
  canvas: {
    pagesCount: '{cur}/{total} pp',
    usedPct: '{pct}% full',
    overflowLabel: '+{px}px over',
    selectRegionForAgent: 'Select Region for Agent',
    cancelSelectRegion: 'Cancel Selection',
    viewPaged: 'Paged',
    viewContinuous: 'Continuous',
    viewInfinite: 'Infinite',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    zoomAuto: 'Auto fit',
    addModule: 'Add Section',
    moveUp: 'Move up',
    moveDown: 'Move down',
    deleteModule: 'Delete section',
    addColumn: 'Add column',
    removeColumn: 'Remove column',
    colDistTitle: 'Column Ratios & Alignment',
    alignLeft: 'Align left',
    alignCenter: 'Center',
    alignRight: 'Align right',
    alignJustify: 'Justify',
    bold: 'Bold',
    italic: 'Italic',
    inlineCode: 'Skill badge',
    highlight: 'Highlight',
    askAiSelection: 'Ask AI to rewrite',
    addComment: 'Add comment',
    styleLoadError: 'Failed to load stylesheet. Please retry.',
  },
  form: {
    replacePhoto: 'Replace Photo',
    uploadPhoto: 'Upload Photo',
    removePhoto: 'Remove Photo',
    linkOptional: 'URL (optional)',
    inlineImagesTitle: 'Inline Images & Watermark',
    inlineImagesHint: 'Insert portfolio thumbnails, badges, or subtle watermarks and control size, alignment, and layer.',
    insertImage: 'Insert Image',
    colSingle: '1 Col',
    colTwo: '2 Cols',
    aiPolish: 'AI Polish',
    aiPolishing: 'Polishing…',
    aiFromNotes: 'From Notes',
    aiNotesPlaceholder: 'Describe what you built, challenges, and rough metrics in plain language — AI turns it into sharp XYZ bullets…',
    aiNotesGenerate: 'Generate Bullets',
    aiAskSection: 'Ask AI',
    reviewComment: 'Comment',
    addModuleBtn: '+ Add Section',
    addModuleTitle: 'Add Resume Section',
    addModuleHint: 'Add education, experience, projects, publications, certifications, or custom sections',
    customModulePlaceholder: 'Custom section title…',
    customModuleCreate: 'Create Section',
    groupExperience: 'Experience & Background',
    groupSupplemental: 'Skills & Extras',
    collapse: 'Collapse',
    expand: 'Expand',
    duplicateEntry: 'Duplicate',
    deleteEntry: 'Delete',
    moveUp: 'Move up',
    moveDown: 'Move down',
    addSummary: 'Add brief context',
    summaryPlaceholder: 'One-line scope, team size, or business context…',
    badgePlaceholder: 'Add tag (Enter)',
    bulletPlaceholder: 'Action verb + what you built + measurable result…',
    itemKeyPlaceholder: 'Category (e.g. Languages)',
    itemValPlaceholder: 'Details…',
    textSectionPlaceholder: '2–3 concise sentences highlighting your core strengths and impact…',
    switchToCanvasHint: 'Switch to Canvas mode to edit lines directly on the page',
    needContentToPolish: 'Add some text first before running AI Polish',
    polishNoSuggestion: 'No suggestion returned. Please retry.',
  },
  inspector: {
    heading: 'Layout & Typography',
    reset: 'Reset',
    resetConfirm: 'Reset font size, spacing, accent color, and custom styles to template defaults?',
    resetConfirmTitle: 'Reset Layout Styles',
    templateLabel: 'Template',
    changeTemplate: 'Switch →',
    typographyHeading: 'Typography & Spacing',
    fontSize: 'Font Size',
    lineHeight: 'Line Height',
    fontFamily: 'Font Family',
    defaultLabel: 'Default',
    letterSpacing: 'Letter Spacing',
    paragraphGap: 'Paragraph Gap',
    moduleGap: 'Section Gap',
    marginY: 'Top / Bottom Margin',
    marginX: 'Left / Right Margin',
    justifyBody: 'Justify body text',
    fineTuneElements: 'Fine-tune element spacing & size',
    accentColor: 'Accent Color',
    avatarAndImages: 'Photo & Images',
    replacePhoto: 'Replace Photo',
    uploadPhoto: 'Upload Photo',
    hide: 'Hide',
    show: 'Show',
    remove: 'Remove',
    resetPosition: 'Reset Position',
    shapeCircle: 'Circle',
    shapeRound: 'Rounded',
    shapeSquare: 'Square',
    avatarWidth: 'Photo Width',
    borderWidth: 'Border Width',
    borderColor: 'Border Color',
    borderNone: 'None',
    shadow: 'Shadow',
    shadowNone: 'None',
    shadowSoft: 'Soft',
    shadowStrong: 'Strong',
    layer: 'Layer',
    layerInline: 'Inline',
    layerFloating: 'Floating',
    layerWatermark: 'Watermark',
    opacity: 'Opacity',
    imageWidth: 'Image Width',
    insertImage: 'Insert Image',
    inlineImagesCount: 'Inline Images ({count})',
    editWatermark: 'Position Watermark',
    doneWatermark: 'Done Positioning',
    pageControl: 'Page Fit',
    autoPages: 'Auto',
    fitToPages: 'Fit to {pages} page(s)',
    paperAndIntl: 'Paper & Regional Norms',
    paperSize: 'Paper Size',
    atsBlindTitle: 'Photo-Free ATS Mode',
    atsBlindDesc: 'Hide headshot photo for US / UK / AU ATS compliance',
    customCss: 'Custom CSS',
    customCssEdit: 'Edit Custom CSS',
    customCssActive: 'Active',
    swatches: ['Sunlit Blue', 'Slate Ink', 'Indigo', 'Emerald', 'Coral', 'Teal', 'Cobalt', 'Slate Gray'],
    borderColors: ['Accent', 'White', 'Mist Gray', 'Slate Ink'],
  },
  ats: {
    fixWithAi: 'Fix ATS Issues with AI Agent',
    weaveKeywordsBtn: 'Weave {count} Missing Keywords with AI',
    showPlainText: 'Show ATS Plain-Text Order',
    hidePlainText: 'Hide ATS Plain-Text Order',
  },
  agent: {
    ariaLabel: 'AI Resume Agent Workbench',
    title: 'AI Resume Agent',
    liveBadge: 'Live Canvas',
    dockBack: 'Dock to side panel',
    popoutWide: 'Pop out wide view',
    newChat: 'New conversation',
    close: 'Close AI Agent',
    cloudAgent: 'Cloud Agent',
    localAgent: 'Local Agent',
    devicesOnline: '{count} local device(s) online',
    localDraftHint: 'Sync this local draft to cloud so your local Agent can edit it live',
    syncCloudBtn: 'Sync to Cloud',
    selectDevice: 'Select local bridge device',
    connectedDevice: 'Connected: {name} · {runner}',
    modeReadOnly: 'Read-only dir',
    modeSandbox: 'MCP Sandbox',
    localTitle: 'Connect Your Local Agent in 1 Click',
    tokenReady: 'Token ready ({prefix}…)',
    localDesc: 'Auto-mints your personal token — paste into Claude Code, Codex, Cursor, or Antigravity to edit this resume live:',
    mintingToken: 'Minting personal token…',
    copiedInstall: 'Copied! Paste into Claude / Codex / Cursor',
    copyInstallBtn: 'Copy 1-Line Auto-Setup Prompt (No Terminal)',
    launchCursor: 'Open in Cursor',
    launchVsCode: 'Open in VS Code',
    copiedBridge: 'Command copied',
    copyBridgeBtn: '1-Line Bridge CLI',
    copiedPrompt: 'Prompt copied',
    copyPromptBtn: 'Copy Edit Prompt',
    localFooterNote: 'Auto-detects claude / codex / opencode',
    manageTokens: 'Manage Tokens →',
    byokActiveTitle: 'Using your own browser-local API key (click to edit)',
    byokBadgePrefix: 'BYOK: ',
    byokBtn: 'Own Key',
    byokBtnTitle: 'Connect your own OpenAI / OpenRouter / Gemini / DeepSeek API key',
    byokFreeQuota: 'Zero Credits',
    proUnlimited: 'Pro Unlimited',
    creditsLeft: '{count} left',
    guestRemaining: 'Free: {count}/5 left',
    guestFreeCta: 'Free trial · Sign in for 10',
    guestTooltip: '5 free guest runs/day — sign in for more',
    loginForProModel: 'Sign in to switch to flagship Pro models',
    engineSuffix: 'Engine',
    aiEngine: 'AI Engine',
    playbookAria: 'Select Resume Scenario Playbook',
    playbookPlaceholder: 'General (Select a target hiring playbook)',
    personaAdd: '+ Profile',
    personaCount: 'Profile +{count}',
    emptyTitle: 'Tell the Agent how to improve this resume',
    emptyDesc: 'Surgical bullet upgrades, JD tailoring, 1-page fit, template switching, and visual inspection — every turn shows a diff with 1-click undo.',
    inputPlaceholder: 'Ask AI to rewrite, tailor to a JD, or tighten layout… (Enter to send)',
    send: 'Send',
    stop: 'Stop',
    viewDiff: 'View Diff',
    hideDiff: 'Hide Diff',
    revertTurn: 'Undo Turn',
    reverted: 'Reverted',
    runningSteps: 'Running {count} step(s)…',
    doneSteps: 'Completed {count} step(s)',
    pendingCommentsTitle: 'Pending Review Comments ({count})',
    applyAllComments: 'Apply All Comments',
    clearComments: 'Clear',
    jdToggle: 'Target JD',
    jdActive: 'JD Attached',
    jdPlaceholder: 'Paste the job description to tailor wording & keywords…',
    copyReply: 'Copy reply',
    copiedReply: 'Copied',
  },
  byok: {
    title: 'Bring Your Own AI Model (BYOK)',
    dialogTitle: 'Custom AI Model (BYOK)',
    dialogDesc: 'Use your own OpenAI-compatible API key stored strictly in this browser without consuming platform credits.',
    activePrefix: 'Active · ',
    offLabel: 'Off (Platform default)',
    enableSwitch: 'Enable BYOK',
    desc: 'Configure OpenAI, OpenRouter, Google Gemini, DeepSeek, or any public HTTPS OpenAI-compatible endpoint with zero sign-in. All AI Agents use your own quota.',
    providerPreset: 'Provider Preset',
    baseUrlLabel: 'API Base URL (Public HTTPS only)',
    modelLabel: 'Model ID',
    apiKeyLabel: 'API Key (Stored locally in this browser only)',
    show: 'Show',
    hide: 'Hide',
    privacyNote: 'Privacy notice: Your API key is stored only in browser localStorage and never persisted to NoteCV databases or logs. Requests relay over HTTPS directly to your provider.',
    clearBtn: 'Clear Local Key',
    testBtn: 'Test Connection',
    saveBtn: 'Save Locally',
    errInvalidConfig: 'Enter a valid public HTTPS Base URL, API Key, and Model ID.',
    errEnableIncomplete: 'Complete HTTPS Base URL, API Key, and Model ID before enabling BYOK.',
    testOk: 'Connected: {model} ({ms}ms)',
    testPassToast: 'BYOK model {model} connected',
    testFailToast: 'Connection failed: {msg}',
    savedEnabledToast: 'BYOK enabled: {model}',
    savedDisabledToast: 'Configuration saved (disabled)',
    clearedToast: 'Cleared local API key and BYOK settings',
  },
  modals: {
    elementMatrixTitle: 'Fine-Tune Element Spacing & Size',
    elementMatrixDesc: 'Adjust margins, font size, and tracking per element with live canvas preview.',
    marginTop: 'Top',
    marginBottom: 'Bottom',
    fontSize: 'Size',
    letterSpacing: 'Tracking',
    resetAll: 'Reset All',
    done: 'Done',
    customCssTitle: 'Custom Resume CSS',
    customCssDesc: 'All selectors are automatically scoped to the resume paper and never affect the editor UI.',
    customCssApply: 'Apply CSS',
    customCssClear: 'Clear Custom CSS',
    historyTitle: 'Version Snapshots & Playback',
    historyDescLocal: 'Recent local snapshots are saved automatically for instant rollback.',
    historyDescCloud: 'Recent cloud versions are stored automatically so you can compare and restore anytime.',
    historyEmpty: 'No version snapshots yet. Snapshots appear automatically as you edit.',
    historyRestore: 'Restore',
    historyCurrent: 'Current',
    saveToMasterTitle: 'Save to Master CV',
    saveToMasterBtn: 'Save to Master',
    cancel: 'Cancel',
    confirm: 'Confirm',
  },
}

const ZH_TW: EditorLocaleCopy = {
  ...ZH,
  toolbar: {
    ...ZH.toolbar,
    toggleLeftExpand: '展開大綱與母庫面板',
    toggleLeftCollapse: '收合大綱與母庫面板',
    toggleRightExpand: '展開右側工作塢（樣式 / ATS / AI）',
    toggleRightCollapse: '收合右側工作塢（樣式 / ATS / AI）',
    saveShortcutTitle: '按 Ctrl/Cmd + S 立即儲存',
    editModeAria: '履歷編輯模式',
    insertTooltip: '一鍵插入實習 / 專案 / 學歷 / 多欄對齊行 / 表格 / 分隔線',
    snippetSection: '經歷',
    snippetLayout: '排版',
    undo: '復原',
    redo: '重做',
    historyTooltip: '版本快照與時間軸回放',
    closeLayoutPanel: '關閉排版面板',
    aiOpenTooltip: '開啟 AI 履歷 Agent（快捷鍵 Ctrl+I）',
    moreToolsLabel: '更多工作區工具',
    hide: '收合',
    on: '已開',
    off: '已關',
    versionHistory: '版本歷史快照',
    copyLiveLink: '複製 Agent 即時觀摩連結',
    syncingCloud: '正在同步雲端…',
    submitTemplate: '投稿為官方範本',
    docsGuide: 'CVMD 語法與 Agent 指南',
    defaultTitle: '我的履歷',
  },
  tabs: { style: '樣式', ats: 'ATS 健檢', ai: 'AI 助手', master: '大履歷母庫', outline: '大綱' },
  canvas: {
    ...ZH.canvas,
    pagesCount: '{cur}/{total} 頁',
    usedPct: '已用 {pct}%',
    overflowLabel: '超出 {px}px',
    selectRegionForAgent: '框選指給 Agent',
    cancelSelectRegion: '取消框選',
    viewPaged: '固定分頁',
    viewContinuous: '連續拼接',
    viewInfinite: '無限高度',
    zoomAuto: '自適應',
    addModule: '加區塊',
    deleteModule: '刪除區塊',
    colDistTitle: '欄寬比例與對齊',
    alignLeft: '靠左對齊',
    alignCenter: '置中',
    alignRight: '靠右對齊',
    alignJustify: '左右對齊',
    askAiSelection: '發給 AI 改寫',
    addComment: '加批註',
    styleLoadError: '樣式載入失敗，請重試',
  },
  form: {
    ...ZH.form,
    replacePhoto: '更換照片',
    uploadPhoto: '上傳照片',
    removePhoto: '移除照片',
    linkOptional: '連結（選填）',
    inlineImagesTitle: '正文插圖與浮水印',
    inlineImagesHint: '支援插入作品截圖或透明底浮水印，並直接調整像素寬高與層級。',
    insertImage: '插入圖片',
    colSingle: '單欄',
    colTwo: '兩欄',
    aiPolish: 'AI 潤飾',
    aiPolishing: '潤飾中…',
    aiFromNotes: '口語生成',
    aiNotesPlaceholder: '用白話輸入這段經歷做的事情與成果，AI 自動整理成專業 STAR 要點…',
    aiNotesGenerate: 'AI 生成要點',
    addModuleBtn: '+ 加區塊',
    addModuleTitle: '新增履歷區塊',
    addModuleHint: '依需求新增學歷、專案、研究、證照等標準區塊',
    customModulePlaceholder: '輸入自訂區塊標題…',
    customModuleCreate: '建立區塊',
    groupExperience: '經歷與實踐',
    groupSupplemental: '技能與補充',
    collapse: '收合',
    expand: '展開',
    duplicateEntry: '複製此段',
    deleteEntry: '刪除此段',
  },
  inspector: {
    ...ZH.inspector,
    heading: '版面與樣式屬性',
    resetConfirm: '確定恢復目前範本的預設字級、間距、配色與自訂樣式？',
    resetConfirmTitle: '重設排版樣式',
    templateLabel: '範本',
    changeTemplate: '更換範本 →',
    typographyHeading: '字級與間距',
    fontSize: '字級',
    fontFamily: '字體',
    defaultLabel: '預設',
    justifyBody: '正文段落左右對齊',
    fineTuneElements: '微調元素間距與字距',
    avatarAndImages: '頭像與圖片',
    replacePhoto: '更換照片',
    uploadPhoto: '上傳照片',
    hide: '隱藏',
    show: '顯示',
    resetPosition: '重設位置',
    shapeCircle: '圓形',
    shapeRound: '圓角',
    avatarWidth: '頭像寬度',
    borderWidth: '邊框粗細',
    borderColor: '邊框色',
    borderNone: '無',
    shadowNone: '無',
    shadowStrong: '立體',
    layer: '圖層位置',
    layerFloating: '自由浮動',
    layerWatermark: '底層浮水印',
    imageWidth: '圖片寬度',
    insertImage: '插入圖片',
    editWatermark: '調整浮水印位置',
    doneWatermark: '完成浮水印調整',
    pageControl: '目標頁數控制',
    autoPages: '自適應',
    fitToPages: '一鍵壓至 {pages} 頁',
    paperAndIntl: '紙張與國際規範',
    paperSize: '紙張尺寸',
    atsBlindTitle: '無照片 ATS 模式',
    atsBlindDesc: '隱藏頭像與敏感欄位，適配歐美/外商 ATS 規範',
    customCss: '自訂 CSS',
    customCssEdit: '編輯自訂 CSS',
    customCssActive: '已啟用',
  },
  ats: {
    fixWithAi: '讓 AI Agent 一鍵修復健檢問題',
    weaveKeywordsBtn: '讓 AI 融入缺失關鍵字（{count} 個）',
    showPlainText: '展開檢視純文字順序',
    hidePlainText: '收合純文字順序',
  },
  agent: {
    ...ZH.agent,
    ariaLabel: 'AI 履歷 Agent 工作台',
    title: 'AI 履歷 Agent',
    liveBadge: '直控畫布',
    cloudAgent: '雲端 Agent',
    localAgent: '本機 Agent',
    byokBtn: '自接模型',
    playbookPlaceholder: '通用場景（選擇對應求職 Playbook）',
    personaAdd: '+ 身分',
    personaCount: '身分 +{count}',
    emptyTitle: '隨時告訴 Agent 你想怎麼調整這份履歷',
    emptyDesc: '支援精準局部改寫、依 JD 客製化、一鍵控頁與範本切換，每輪改動皆可對比 Diff 並一鍵復原。',
    inputPlaceholder: '輸入修改指令，或貼上職缺 JD…',
    send: '傳送',
    viewDiff: '檢視對比',
    hideDiff: '收合對比',
    revertTurn: '復原本輪改動',
    reverted: '已復原',
  },
  byok: {
    ...ZH.byok,
    title: '接入自己的 AI 模型（BYOK）',
    dialogTitle: '自接 AI 模型設定（BYOK）',
    dialogDesc: '設定自己的 OpenAI 相容金鑰，僅儲存於目前瀏覽器本機，免扣平台額度。',
    enableSwitch: '啟用自接模型',
    providerPreset: '選擇服務商預設',
    clearBtn: '清除本機金鑰',
    testBtn: '測試連線',
    saveBtn: '儲存本機設定',
  },
}

const JA: EditorLocaleCopy = {
  ...EN,
  toolbar: {
    ...EN.toolbar,
    toggleLeftExpand: 'アウトラインとマスター経歴を表示',
    toggleLeftCollapse: 'アウトラインとマスター経歴を隠す',
    toggleRightExpand: '右ドックを表示（スタイル / ATS / AI）',
    toggleRightCollapse: '右ドックを隠す（スタイル / ATS / AI）',
    saveShortcutTitle: 'Ctrl/Cmd + S で今すぐ保存',
    editModeAria: '履歴書編集モード',
    insertTooltip: '職歴・プロジェクト・学歴・複数列行・表・区切り線を挿入',
    snippetSection: '項目',
    snippetLayout: 'レイアウト',
    undo: '元に戻す',
    redo: 'やり直す',
    historyTooltip: 'バージョン履歴・復元',
    closeLayoutPanel: 'レイアウト設定を閉じる',
    aiOpenTooltip: 'AI エージェントを開く (Ctrl+I)',
    moreToolsLabel: 'その他のツール',
    hide: '隠す',
    on: 'オン',
    off: 'オフ',
    versionHistory: 'バージョン履歴',
    copyLiveLink: 'ライブ視聴リンクをコピー',
    syncingCloud: 'クラウド同期中…',
    submitTemplate: 'カスタムテンプレートを投稿',
    docsGuide: 'CVMD・Agent ガイド',
    defaultTitle: '履歴書・職務経歴書',
  },
  tabs: { style: 'スタイル', ats: 'ATS診断', ai: 'AIアシスタント', master: 'マスター経歴', outline: '構成' },
  canvas: {
    ...EN.canvas,
    pagesCount: '{cur}/{total} ページ',
    usedPct: '使用率 {pct}%',
    overflowLabel: '+{px}px 超過',
    selectRegionForAgent: '範囲指定してAIへ',
    cancelSelectRegion: '選択を解除',
    viewPaged: 'ページ分割',
    viewContinuous: '連続表示',
    viewInfinite: '無制限',
    zoomIn: '拡大',
    zoomOut: '縮小',
    zoomAuto: '自動',
    addModule: '項目を追加',
    moveUp: '上へ',
    moveDown: '下へ',
    deleteModule: '項目を削除',
    colDistTitle: '列幅と配置',
    alignLeft: '左揃え',
    alignCenter: '中央揃え',
    alignRight: '右揃え',
    alignJustify: '両端揃え',
    bold: '太字',
    italic: '斜体',
    inlineCode: 'スキルタグ',
    highlight: '強調',
    askAiSelection: 'AIで推敲',
    addComment: 'コメント追加',
  },
  form: {
    ...EN.form,
    replacePhoto: '写真を変更',
    uploadPhoto: '写真をアップロード',
    removePhoto: '写真を削除',
    linkOptional: 'URL（任意）',
    inlineImagesTitle: '本文画像・透かし',
    inlineImagesHint: 'ポートフォリオ画像やロゴを挿入し、サイズや配置を直接調整できます。',
    insertImage: '画像を挿入',
    colSingle: '1列',
    colTwo: '2列',
    aiPolish: 'AI推敲',
    aiPolishing: '推敲中…',
    aiFromNotes: 'メモから生成',
    aiNotesPlaceholder: '担当業務や成果を箇条書きや話し言葉で入力すると、AIが職務経歴書向けに整えます…',
    aiNotesGenerate: 'AIで生成',
    aiAskSection: 'AIに依頼',
    reviewComment: 'コメント',
    addModuleBtn: '+ 項目を追加',
    addModuleTitle: 'セクションを追加',
    addModuleHint: '学歴・職歴・プロジェクト・資格・自己PRなどを追加',
    customModulePlaceholder: 'カスタム見出し名…',
    customModuleCreate: '追加する',
    groupExperience: '経歴・実績',
    groupSupplemental: 'スキル・補足',
    collapse: '閉じる',
    expand: '開く',
    duplicateEntry: '複製',
    deleteEntry: '削除',
    moveUp: '上へ',
    moveDown: '下へ',
  },
  inspector: {
    ...EN.inspector,
    heading: 'レイアウト・スタイル',
    reset: 'リセット',
    resetConfirm: 'フォントサイズ・余白・テーマカラー・カスタムCSSを初期値に戻しますか？',
    resetConfirmTitle: 'スタイルをリセット',
    templateLabel: 'テンプレート',
    changeTemplate: '変更 →',
    typographyHeading: '文字と余白',
    fontSize: '文字サイズ',
    lineHeight: '行間',
    fontFamily: 'フォント',
    defaultLabel: '標準',
    letterSpacing: '文字間隔',
    paragraphGap: '段落間隔',
    moduleGap: 'セクション間隔',
    marginY: '上下余白',
    marginX: '左右余白',
    justifyBody: '本文を両端揃え',
    fineTuneElements: '要素ごとの余白・サイズを微調整',
    accentColor: 'テーマカラー',
    avatarAndImages: '証明写真・画像',
    replacePhoto: '写真を変更',
    uploadPhoto: '写真を追加',
    hide: '非表示',
    show: '表示',
    remove: '削除',
    resetPosition: '位置をリセット',
    shapeCircle: '丸形',
    shapeRound: '角丸',
    shapeSquare: '四角',
    avatarWidth: '写真幅',
    borderWidth: '枠線',
    borderColor: '枠線色',
    borderNone: 'なし',
    shadow: '影',
    shadowNone: 'なし',
    shadowSoft: '弱',
    shadowStrong: '強',
    layer: 'レイヤー',
    layerInline: '本文内',
    layerFloating: '自由配置',
    layerWatermark: '透かし背景',
    opacity: '不透明度',
    imageWidth: '画像幅',
    insertImage: '画像を挿入',
    pageControl: 'ページ数調整',
    autoPages: '自動',
    fitToPages: '{pages} ページに収める',
    paperAndIntl: '用紙・地域設定',
    paperSize: '用紙サイズ',
    atsBlindTitle: '写真なし ATS モード',
    atsBlindDesc: '外資系・海外応募向けに写真を非表示にします',
    customCss: 'カスタム CSS',
    customCssEdit: 'カスタム CSS を編集',
    customCssActive: '適用中',
  },
  ats: {
    fixWithAi: 'AI で ATS 診断の改善点を修正',
    weaveKeywordsBtn: '不足キーワード {count} 件を AI で反映',
    showPlainText: 'ATS 抽出テキストを表示',
    hidePlainText: 'ATS 抽出テキストを隠す',
  },
  agent: {
    ...EN.agent,
    title: 'AI 履歴書エージェント',
    liveBadge: '直接編集',
    cloudAgent: 'クラウド AI',
    localAgent: 'ローカル Agent',
    byokBtn: '独自 API',
    playbookPlaceholder: '標準（日本の履歴書 / 外資系など目的を選択）',
    personaAdd: '+ 属性',
    personaCount: '属性 +{count}',
    emptyTitle: 'AI に改善したい内容を伝えてください',
    emptyDesc: '職務経歴書の推敲、求人票（JD）への最適化、ページ数調整、テンプレート変更をワンクリックで実行できます。',
    inputPlaceholder: '修正指示や求人票（JD）を入力…',
    send: '送信',
    stop: '停止',
    viewDiff: '差分を見る',
    hideDiff: '差分を閉じる',
    revertTurn: 'この変更を戻す',
    reverted: '復元済み',
  },
  byok: {
    ...EN.byok,
    title: '独自 AI モデル接続（BYOK）',
    dialogTitle: '独自 AI モデル設定（BYOK）',
    enableSwitch: 'BYOK を有効化',
    providerPreset: 'プロバイダー選択',
    clearBtn: 'キーを削除',
    testBtn: '接続テスト',
    saveBtn: 'ローカルに保存',
  },
}

const KO: EditorLocaleCopy = {
  ...EN,
  toolbar: {
    ...EN.toolbar,
    toggleLeftExpand: '개요 및 마스터 경력 패널 열기',
    toggleLeftCollapse: '개요 및 마스터 경력 패널 닫기',
    toggleRightExpand: '오른쪽 패널 열기 (스타일 / ATS / AI)',
    toggleRightCollapse: '오른쪽 패널 닫기',
    saveShortcutTitle: 'Ctrl/Cmd + S로 즉시 저장',
    editModeAria: '이력서 편집 모드',
    snippetSection: '섹션',
    snippetLayout: '레이아웃',
    undo: '실행 취소',
    redo: '다시 실행',
    historyTooltip: '버전 기록 및 복원',
    closeLayoutPanel: '레이아웃 패널 닫기',
    moreToolsLabel: '추가 도구',
    hide: '숨기기',
    versionHistory: '버전 기록',
    copyLiveLink: '실시간 보기 링크 복사',
    syncingCloud: '클라우드 동기화 중…',
    submitTemplate: '커스텀 템플릿 제출',
    docsGuide: 'CVMD 및 Agent 가이드',
    defaultTitle: '내 이력서',
  },
  tabs: { style: '스타일', ats: 'ATS 진단', ai: 'AI 어시스턴트', master: '마스터 경력', outline: '개요' },
  canvas: {
    ...EN.canvas,
    pagesCount: '{cur}/{total}페이지',
    usedPct: '{pct}% 채움',
    overflowLabel: '+{px}px 초과',
    selectRegionForAgent: '영역 지정해 AI 요청',
    cancelSelectRegion: '선택 취소',
    viewPaged: '페이지 분할',
    viewContinuous: '연속 보기',
    viewInfinite: '무한 스크롤',
    zoomAuto: '자동 맞춤',
    addModule: '섹션 추가',
    moveUp: '위로',
    moveDown: '아래로',
    deleteModule: '섹션 삭제',
    colDistTitle: '열 비율 및 정렬',
    alignLeft: '왼쪽 정렬',
    alignCenter: '가운데 정렬',
    alignRight: '오른쪽 정렬',
    alignJustify: '양쪽 맞춤',
    bold: '굵게',
    italic: '기울임',
    askAiSelection: 'AI 다듬기',
    addComment: '코멘트',
  },
  form: {
    ...EN.form,
    replacePhoto: '사진 변경',
    uploadPhoto: '사진 업로드',
    removePhoto: '사진 삭제',
    linkOptional: '링크 (선택)',
    inlineImagesTitle: '본문 이미지 · 워터마크',
    insertImage: '이미지 삽입',
    colSingle: '1열',
    colTwo: '2열',
    aiPolish: 'AI 다듬기',
    aiPolishing: '다듬는 중…',
    aiFromNotes: '메모로 작성',
    aiNotesGenerate: 'AI로 생성',
    addModuleBtn: '+ 섹션 추가',
    addModuleTitle: '이력서 섹션 추가',
    customModulePlaceholder: '직접 섹션 제목 입력…',
    customModuleCreate: '추가',
    groupExperience: '경력 · 활동',
    groupSupplemental: '기술 · 기타',
    collapse: '접기',
    expand: '펼치기',
    duplicateEntry: '복제',
    deleteEntry: '삭제',
  },
  inspector: {
    ...EN.inspector,
    heading: '레이아웃 및 스타일',
    reset: '초기화',
    templateLabel: '템플릿',
    changeTemplate: '변경 →',
    typographyHeading: '글꼴 및 간격',
    fontSize: '글자 크기',
    lineHeight: '줄 간격',
    fontFamily: '글꼴',
    defaultLabel: '기본',
    letterSpacing: '자간',
    paragraphGap: '문단 간격',
    moduleGap: '섹션 간격',
    marginY: '상하 여백',
    marginX: '좌우 여백',
    justifyBody: '본문 양쪽 맞춤',
    fineTuneElements: '요소별 여백·크기 미세 조정',
    accentColor: '강조 색상',
    avatarAndImages: '사진 및 이미지',
    replacePhoto: '사진 변경',
    uploadPhoto: '사진 추가',
    hide: '숨기기',
    show: '표시',
    remove: '삭제',
    shapeCircle: '원형',
    shapeRound: '둥근 사각',
    shapeSquare: '사각형',
    avatarWidth: '사진 너비',
    borderWidth: '테두리',
    paperAndIntl: '용지 및 글로벌 규격',
    paperSize: '용지 크기',
    atsBlindTitle: '사진 제외 ATS 모드',
    customCss: '커스텀 CSS',
    customCssEdit: 'CSS 편집',
  },
  ats: {
    fixWithAi: 'AI 에이전트로 ATS 항목 개선',
    weaveKeywordsBtn: '누락 키워드 {count}개 AI 반영',
    showPlainText: 'ATS 텍스트 추출 순서 보기',
    hidePlainText: 'ATS 텍스트 숨기기',
  },
  agent: {
    ...EN.agent,
    title: 'AI 이력서 에이전트',
    liveBadge: '실시간 편집',
    cloudAgent: '클라우드 AI',
    localAgent: '로컬 Agent',
    byokBtn: '자체 키',
    playbookPlaceholder: '일반 (지원 분야별 플레이북 선택)',
    personaAdd: '+ 대상',
    personaCount: '대상 +{count}',
    emptyTitle: '이력서에서 개선하고 싶은 부분을 말씀해 주세요',
    inputPlaceholder: '수정 요청이나 채용공고(JD)를 입력하세요…',
    send: '전송',
    stop: '중지',
    viewDiff: '변경 비교',
    hideDiff: '비교 닫기',
    revertTurn: '되돌리기',
    reverted: '복원됨',
  },
  byok: {
    ...EN.byok,
    title: '자체 AI 모델 연결 (BYOK)',
    dialogTitle: '자체 AI 모델 설정 (BYOK)',
    enableSwitch: 'BYOK 사용',
    providerPreset: '공급자 선택',
    clearBtn: '키 삭제',
    testBtn: '연결 테스트',
    saveBtn: '로컬 저장',
  },
}

const DE: EditorLocaleCopy = {
  ...EN,
  toolbar: {
    ...EN.toolbar,
    toggleLeftExpand: 'Gliederung & Master-CV einblenden',
    toggleLeftCollapse: 'Gliederung & Master-CV ausblenden',
    toggleRightExpand: 'Rechte Seitenleiste öffnen (Stil / ATS / KI)',
    toggleRightCollapse: 'Rechte Seitenleiste schließen',
    editModeAria: 'Lebenslauf-Bearbeitungsmodus',
    snippetSection: 'Abschnitt',
    snippetLayout: 'Layout',
    undo: 'Rückgängig',
    redo: 'Wiederholen',
    historyTooltip: 'Versionsverlauf',
    moreToolsLabel: 'Weitere Werkzeuge',
    hide: 'Ausblenden',
    versionHistory: 'Versionsverlauf',
    docsGuide: 'CVMD- & Agent-Hilfe',
    defaultTitle: 'Mein Lebenslauf',
  },
  tabs: { style: 'Stil', ats: 'ATS-Check', ai: 'KI-Agent', master: 'Master-CV', outline: 'Gliederung' },
  canvas: {
    ...EN.canvas,
    pagesCount: '{cur}/{total} S.',
    usedPct: '{pct}% gefüllt',
    selectRegionForAgent: 'Bereich für KI markieren',
    cancelSelectRegion: 'Auswahl abbrechen',
    viewPaged: 'Seiten',
    viewContinuous: 'Fortlaufend',
    viewInfinite: 'Unbegrenzt',
    zoomAuto: 'Auto',
    addModule: 'Abschnitt +',
    alignLeft: 'Linksbündig',
    alignCenter: 'Zentriert',
    alignRight: 'Rechtsbündig',
    alignJustify: 'Blocksatz',
    bold: 'Fett',
    italic: 'Kursiv',
    askAiSelection: 'Mit KI optimieren',
    addComment: 'Kommentar',
  },
  form: {
    ...EN.form,
    replacePhoto: 'Foto ändern',
    uploadPhoto: 'Foto hochladen',
    removePhoto: 'Entfernen',
    linkOptional: 'URL (optional)',
    inlineImagesTitle: 'Bilder & Wasserzeichen',
    insertImage: 'Bild einfügen',
    colSingle: '1 Spalte',
    colTwo: '2 Spalten',
    aiPolish: 'KI-Feinschliff',
    aiPolishing: 'Optimiert…',
    aiFromNotes: 'Aus Notizen',
    addModuleBtn: '+ Abschnitt',
    addModuleTitle: 'Abschnitt hinzufügen',
    customModuleCreate: 'Erstellen',
    collapse: 'Zuklappen',
    expand: 'Aufklappen',
    duplicateEntry: 'Duplizieren',
    deleteEntry: 'Löschen',
  },
  inspector: {
    ...EN.inspector,
    heading: 'Layout & Typografie',
    reset: 'Zurücksetzen',
    templateLabel: 'Vorlage',
    changeTemplate: 'Wechseln →',
    typographyHeading: 'Schrift & Abstände',
    fontSize: 'Schriftgröße',
    lineHeight: 'Zeilenhöhe',
    fontFamily: 'Schriftart',
    defaultLabel: 'Standard',
    letterSpacing: 'Zeichenabstand',
    paragraphGap: 'Absatzabstand',
    moduleGap: 'Abschnittsabstand',
    marginY: 'Rand oben/unten',
    marginX: 'Rand links/rechts',
    justifyBody: 'Blocksatz für Fließtext',
    fineTuneElements: 'Element-Abstände feinjustieren',
    accentColor: 'Akzentfarbe',
    avatarAndImages: 'Foto & Bilder',
    replacePhoto: 'Foto ändern',
    uploadPhoto: 'Foto hochladen',
    hide: 'Ausblenden',
    show: 'Einblenden',
    remove: 'Entfernen',
    shapeCircle: 'Kreis',
    shapeRound: 'Abgerundet',
    shapeSquare: 'Quadrat',
    avatarWidth: 'Fotobreite',
    borderWidth: 'Rahmen',
    paperAndIntl: 'Papierformat & Normen',
    paperSize: 'Papierformat',
    atsBlindTitle: 'Foto-freier ATS-Modus',
    customCss: 'Eigenes CSS',
    customCssEdit: 'CSS bearbeiten',
  },
  ats: {
    fixWithAi: 'ATS-Hinweise mit KI beheben',
    weaveKeywordsBtn: '{count} fehlende Keywords mit KI ergänzen',
    showPlainText: 'ATS-Klartextreihenfolge anzeigen',
    hidePlainText: 'ATS-Klartext ausblenden',
  },
  agent: {
    ...EN.agent,
    title: 'KI-Lebenslauf-Agent',
    liveBadge: 'Live-Canvas',
    cloudAgent: 'Cloud-KI',
    localAgent: 'Lokaler Agent',
    byokBtn: 'Eigener Key',
    playbookPlaceholder: 'Allgemein (Playbook nach Region/Ziel wählen)',
    personaAdd: '+ Profil',
    personaCount: 'Profil +{count}',
    emptyTitle: 'Sagen Sie der KI, was Sie optimieren möchten',
    inputPlaceholder: 'Anweisung oder Stellenanzeige eingeben…',
    send: 'Senden',
    stop: 'Stopp',
    viewDiff: 'Änderungen',
    hideDiff: 'Schließen',
    revertTurn: 'Rückgängig',
    reverted: 'Zurückgesetzt',
  },
  byok: {
    ...EN.byok,
    title: 'Eigenes KI-Modell verbinden (BYOK)',
    dialogTitle: 'Eigenes KI-Modell (BYOK)',
    enableSwitch: 'BYOK aktivieren',
    providerPreset: 'Anbieter-Vorlage',
    clearBtn: 'Key löschen',
    testBtn: 'Verbindung testen',
    saveBtn: 'Lokal speichern',
  },
}

const FR: EditorLocaleCopy = {
  ...EN,
  toolbar: {
    ...EN.toolbar,
    toggleLeftExpand: 'Afficher le plan et Master CV',
    toggleLeftCollapse: 'Masquer le plan et Master CV',
    toggleRightExpand: 'Afficher le panneau droit (Style / ATS / IA)',
    toggleRightCollapse: 'Masquer le panneau droit',
    editModeAria: "Mode d'édition du CV",
    snippetSection: 'Rubrique',
    snippetLayout: 'Mise en page',
    undo: 'Annuler',
    redo: 'Rétablir',
    historyTooltip: 'Historique des versions',
    moreToolsLabel: "Plus d'outils",
    hide: 'Masquer',
    versionHistory: 'Historique des versions',
    docsGuide: 'Guide CVMD & Agent',
    defaultTitle: 'Mon CV',
  },
  tabs: { style: 'Style', ats: 'Audit ATS', ai: 'Agent IA', master: 'Master CV', outline: 'Plan' },
  canvas: {
    ...EN.canvas,
    pagesCount: '{cur}/{total} p.',
    usedPct: '{pct}% rempli',
    selectRegionForAgent: "Sélectionner une zone pour l'IA",
    cancelSelectRegion: 'Annuler la sélection',
    viewPaged: 'Paginé',
    viewContinuous: 'Continu',
    viewInfinite: 'Infini',
    zoomAuto: 'Auto',
    addModule: '+ Rubrique',
    alignLeft: 'Gauche',
    alignCenter: 'Centrer',
    alignRight: 'Droite',
    alignJustify: 'Justifier',
    bold: 'Gras',
    italic: 'Italique',
    askAiSelection: "Réécrire avec l'IA",
    addComment: 'Commenter',
  },
  form: {
    ...EN.form,
    replacePhoto: 'Changer la photo',
    uploadPhoto: 'Ajouter une photo',
    removePhoto: 'Supprimer',
    linkOptional: 'Lien (optionnel)',
    inlineImagesTitle: 'Images & Filigrane',
    insertImage: 'Insérer une image',
    colSingle: '1 col.',
    colTwo: '2 col.',
    aiPolish: 'Améliorer (IA)',
    aiPolishing: 'En cours…',
    aiFromNotes: 'Depuis notes',
    addModuleBtn: '+ Rubrique',
    addModuleTitle: 'Ajouter une rubrique',
    customModuleCreate: 'Créer',
    collapse: 'Réduire',
    expand: 'Déplier',
    duplicateEntry: 'Dupliquer',
    deleteEntry: 'Supprimer',
  },
  inspector: {
    ...EN.inspector,
    heading: 'Mise en page & Style',
    reset: 'Réinitialiser',
    templateLabel: 'Modèle',
    changeTemplate: 'Changer →',
    typographyHeading: 'Typographie & Espacement',
    fontSize: 'Taille',
    lineHeight: 'Interligne',
    fontFamily: 'Police',
    defaultLabel: 'Défaut',
    letterSpacing: 'Espacement',
    paragraphGap: 'Écart paragraphes',
    moduleGap: 'Écart rubriques',
    marginY: 'Marges haut/bas',
    marginX: 'Marges gauche/droite',
    justifyBody: 'Justifier le texte',
    fineTuneElements: 'Ajuster les espacements par élément',
    accentColor: "Couleur d'accent",
    avatarAndImages: 'Photo & Images',
    replacePhoto: 'Changer la photo',
    uploadPhoto: 'Ajouter une photo',
    hide: 'Masquer',
    show: 'Afficher',
    remove: 'Supprimer',
    shapeCircle: 'Cercle',
    shapeRound: 'Arrondi',
    shapeSquare: 'Carré',
    avatarWidth: 'Largeur photo',
    borderWidth: 'Bordure',
    paperAndIntl: 'Format & Normes',
    paperSize: 'Format papier',
    atsBlindTitle: 'Mode ATS sans photo',
    customCss: 'CSS personnalisé',
    customCssEdit: 'Éditer le CSS',
  },
  ats: {
    fixWithAi: "Corriger les points ATS avec l'IA",
    weaveKeywordsBtn: 'Intégrer {count} mots-clés manquants (IA)',
    showPlainText: 'Afficher le texte brut ATS',
    hidePlainText: 'Masquer le texte brut ATS',
  },
  agent: {
    ...EN.agent,
    title: 'Agent IA CV',
    liveBadge: 'Direct',
    cloudAgent: 'Agent Cloud',
    localAgent: 'Agent Local',
    byokBtn: 'Ma clé API',
    playbookPlaceholder: 'Général (Choisir un playbook métier)',
    personaAdd: '+ Profil',
    personaCount: 'Profil +{count}',
    emptyTitle: "Indiquez à l'IA comment améliorer ce CV",
    inputPlaceholder: "Saisissez une consigne ou collez l'offre d'emploi…",
    send: 'Envoyer',
    stop: 'Arrêter',
    viewDiff: 'Voir le diff',
    hideDiff: 'Masquer',
    revertTurn: 'Annuler ce tour',
    reverted: 'Annulé',
  },
  byok: {
    ...EN.byok,
    title: 'Connecter votre propre modèle IA (BYOK)',
    dialogTitle: 'Modèle IA personnalisé (BYOK)',
    enableSwitch: 'Activer BYOK',
    providerPreset: 'Fournisseur',
    clearBtn: 'Effacer la clé',
    testBtn: 'Tester',
    saveBtn: 'Enregistrer',
  },
}

export const EDITOR_COPY: Readonly<Record<Locale, EditorLocaleCopy>> = {
  zh: ZH,
  en: EN,
  'zh-TW': ZH_TW,
  ja: JA,
  ko: KO,
  de: DE,
  fr: FR,
}

export function getEditorCopy(locale: Locale): EditorLocaleCopy {
  return EDITOR_COPY[locale] ?? EDITOR_COPY.en
}

export function fmtEditor(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`))
}
