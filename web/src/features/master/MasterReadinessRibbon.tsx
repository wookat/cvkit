// 方案 C 明朗轻盈「大简历状态概览带」：纯扁平晴空淡蓝底 + 极简进度圆环 + 一键直达名片头/JD派生/旧简历导入
import { Button, Icon } from '../../design-system'
import type { MasterReadinessSummary } from './masterReadiness'

export default function MasterReadinessRibbon({
  readiness,
  isEn = false,
  onOpenProfile,
  onOpenJd,
  onImportResume,
  onGoResumes,
}: {
  readiness: MasterReadinessSummary
  isEn?: boolean
  onOpenProfile: () => void
  onOpenJd: () => void
  onImportResume: () => void
  onGoResumes: () => void
}) {
  const radius = 19
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - readiness.score / 100)

  const headline =
    readiness.level === 'empty'
      ? isEn
        ? 'Start building your master career archive'
        : '开始沉淀你的个人大简历，一次录入终身复用'
      : readiness.level === 'ready'
        ? isEn
          ? 'Your master CV is ready for role-tailored derivation'
          : '母库状态良好，已做好按岗位一键派生准备'
        : isEn
          ? 'Keep adding profile details or experiences to reach full readiness'
          : '补充个人名片头或更多经历分支，让每次投递更从容'

  return (
    <section
      aria-label={isEn ? 'Master CV readiness overview' : '大简历母库状态概览'}
      className="relative overflow-hidden rounded-[var(--radius-xl)] bg-[var(--surface-sky)] border border-[var(--accent-border)]/70 px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3.5"
    >
      {/* 极轻纯扁平装饰弧线（无阴影、无渐变发光） */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 96"
        fill="none"
        className="pointer-events-none hidden lg:block absolute right-36 top-0 h-full w-64 text-[var(--action-primary-bg)] opacity-[0.06]"
      >
        <circle cx="200" cy="110" r="96" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="200" cy="110" r="64" stroke="currentColor" strokeWidth="1.5" />
      </svg>

      <div className="relative flex items-center gap-3.5 min-w-0">
        {/* 44px 纯扁平环形就绪度 */}
        <div className="relative w-11 h-11 shrink-0 flex items-center justify-center">
          <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true" className="-rotate-90">
            <circle
              cx="22"
              cy="22"
              r={radius}
              fill="none"
              stroke="var(--accent-border)"
              strokeWidth="3"
            />
            <circle
              cx="22"
              cy="22"
              r={radius}
              fill="none"
              stroke="var(--action-primary-bg)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-300"
            />
          </svg>
          <span className="absolute font-studio-mono text-[11px] font-semibold text-[var(--accent-fg)]">
            {readiness.score}%
          </span>
        </div>

        <div className="min-w-0 space-y-1">
          <div className="text-[13.5px] font-semibold text-[var(--ink-primary)] leading-snug">{headline}</div>
          <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-[12px] text-[var(--ink-secondary)]">
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-1 font-medium cursor-pointer transition-colors hover:underline text-[var(--ink-secondary)] hover:text-[var(--accent-fg)]"
            >
              <Icon
                name={readiness.hasProfileHeader ? 'check' : 'user'}
                size={12.5}
                className={readiness.hasProfileHeader ? 'text-[var(--status-success-fg)]' : 'text-[var(--accent-fg)]'}
              />
              <span className={readiness.hasProfileHeader ? 'text-[var(--status-success-fg)]' : 'text-[var(--accent-fg)]'}>
                {readiness.hasProfileHeader
                  ? isEn
                    ? 'Profile Ready'
                    : '个人名片头已完善'
                  : isEn
                    ? 'Add Profile Header'
                    : '补充个人名片头'}
              </span>
            </button>

            <span className="font-studio-mono">
              {isEn ? `${readiness.itemCount} experiences` : `核心经历 ${readiness.itemCount} 段`}
            </span>
            <span className="font-studio-mono">
              {isEn ? `${readiness.branchCount} branches` : `表达分支 ${readiness.branchCount} 个`}
            </span>

            {readiness.derivedCount > 0 && (
              <button
                type="button"
                onClick={onGoResumes}
                className="font-studio-mono text-[var(--accent-fg)] hover:underline cursor-pointer"
              >
                {isEn ? `${readiness.derivedCount} derived resumes` : `已派生 ${readiness.derivedCount} 份简历`}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="relative flex items-center gap-2 shrink-0 flex-wrap">
        {readiness.itemCount === 0 ? (
          <Button variant="primary" size="sm" icon="upload" onClick={onImportResume}>
            {isEn ? 'Import Existing Resume' : '导入旧简历快速建库'}
          </Button>
        ) : (
          <Button variant="primary" size="sm" icon="wand" onClick={onOpenJd}>
            {isEn ? 'Tailor Resume by JD' : '按 JD 一键匹配派生'}
          </Button>
        )}
      </div>
    </section>
  )
}
