// 编辑器 AI 面板：生成/润色/校对/评分/按评分修复/补缺/翻译（修复评分结果显示 Bug + 访客引导登录）
import { useState } from 'react'
import { api } from '../../core/api/client'
import { useAuth } from '../../core/auth'

export default function AiPanel({ md, onApply, onClose }: {
  md: string
  onApply: (md: string, mode: 'replace' | 'append') => void
  onClose: () => void
}) {
  const { isAuthed, me, login, refreshMe } = useAuth()
  const [jd, setJd] = useState('')
  const [cmd, setCmd] = useState('')
  const [busy, setBusy] = useState('')
  const [out, setOut] = useState('')
  const [err, setErr] = useState('')
  const [lastAction, setLastAction] = useState('')

  const run = async (a: string) => {
    setBusy(a); setErr('')
    if (a !== 'fix') setOut('')
    try {
      const arg = a === 'edit' ? cmd : (a === 'fix' ? (lastAction === 'score' && out ? out.slice(0, 2000) : jd) : jd)
      const res = await api.ai(a, md, arg)
      setOut(res.text)
      setLastAction(a)
      refreshMe()
    } catch (e: any) {
      setErr(
        e?.code === 'llm_not_configured'
          ? '站点暂未配置 AI 密钥（LLM_API_KEY），请联系管理员在 Cloudflare Pages Secrets 中配置后重试。'
          : '失败：' + String(e?.message || e).slice(0, 120),
      )
    }
    setBusy('')
  }

  return (
    <div className="fixed right-4 bottom-4 w-96 max-w-[92vw] border rounded-xl shadow-lg p-3.5 bg-white text-sm space-y-2.5 z-50">
      <div className="flex items-center gap-2">
        <b>AI 助手</b>
        {isAuthed && me && (
          <span className="text-[11px] cv-sub">
            {me.isPro ? 'Pro 无限次' : `剩余 ${me.aiCredits} 次`}
          </span>
        )}
        <button className="text-xs text-neutral-400 ml-auto cursor-pointer" onClick={onClose}>收起</button>
      </div>

      {!isAuthed ? (
        <div className="space-y-2.5 py-2 text-xs cv-sub">
          <p>登录 Zalize 账号即可使用 AI 润色、简历评分、按评分修复、补缺与翻译（新用户赠送 10 次免费额度，每日签到再领 +3 次）。</p>
          <button className="cv-btn cv-btn-primary w-full justify-center" onClick={() => login()}>
            登录 Zalize 账号使用 AI →
          </button>
        </div>
      ) : (
        <>
          <input
            className="w-full border rounded px-2 py-1 text-xs"
            placeholder="目标岗位 JD（生成 / 翻译语言可选）"
            value={jd}
            onChange={e => setJd(e.target.value)}
          />
          <div className="flex gap-2">
            <input
              className="flex-1 border rounded px-2 py-1 text-xs"
              placeholder="说句话就改：如「项目改成突出高并发」"
              value={cmd}
              onChange={e => setCmd(e.target.value)}
            />
            <button
              className="bg-green-600 text-white rounded px-2.5 py-1 text-xs cursor-pointer disabled:opacity-50"
              disabled={!!busy || !cmd.trim()}
              onClick={() => run('edit')}
            >
              {busy === 'edit' ? '…' : '改稿'}
            </button>
          </div>
          <div className="flex gap-1.5 flex-wrap">
            {[['gen', '生成'], ['perf', '润色'], ['proof', '校对'], ['score', '评分'], ['fix', '按评分修复'], ['fill', '补缺'], ['translate', '翻译']].map(([a, l]) => (
              <button
                key={a}
                className="border rounded px-2 py-1 text-xs hover:bg-neutral-50 cursor-pointer disabled:opacity-50"
                disabled={!!busy}
                onClick={() => run(a)}
              >
                {busy === a ? '…' : l}
              </button>
            ))}
          </div>
          {err && <div className="text-xs text-red-500">{err}</div>}
          {out && (
            <>
              <pre className="whitespace-pre-wrap border rounded p-2 text-xs max-h-52 overflow-auto bg-neutral-50">{out}</pre>
              {lastAction === 'score' ? (
                <div className="flex gap-2">
                  <button
                    className="bg-blue-600 text-white rounded px-3 py-1 text-xs cursor-pointer disabled:opacity-50"
                    disabled={!!busy}
                    onClick={() => run('fix')}
                  >
                    {busy === 'fix' ? '修复中…' : '按此评分一键修复'}
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button className="bg-black text-white rounded px-2.5 py-1 text-xs cursor-pointer" onClick={() => onApply(out, 'replace')}>替换全文</button>
                  <button className="border rounded px-2.5 py-1 text-xs cursor-pointer" onClick={() => onApply(out, 'append')}>追加到末尾</button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
