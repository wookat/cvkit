import { SITE_METRICS } from '../../shared/siteMetrics'
import { intlTemplateCardsHtml, renderIntlSeoPage } from '../_seo/intlRender'

const TPL_N = SITE_METRICS.templateCount

const FAQS: ReadonlyArray<readonly [string, string]> = [
  ['職務経歴書と履歴書の違いは何ですか？', '履歴書は学歴・職歴・資格などの基本プロフィールを確認する書類である一方、職務経歴書（A4 1〜2枚）はこれまでの具体的な業務内容・課題解決プロセス・定量成果・再現性のあるスキルを伝える中途採用の最重要書類です。'],
  ['職務経歴書に証明写真は必要ですか？', '原則不要です。証明写真は履歴書に添付し、職務経歴書は「職務要約 → 職務経歴（逆編年体またはキャリア式）→ 活かせる経験・技術 → 自己PR」の読みやすさに集中させるのが日本の標準マナーです。'],
  ['エンジニア向けの GitHub / Qiita / Zenn リンクや技術スタック表にも対応していますか？', 'はい。CVMD 1.0 の :github: :qiita: :zenn: アイコン構文や、エンジニア特化の「GitHub風 職務経歴書テンプレート（fg_270_ja_github_shokumu）」を登録不要ですぐ利用できます。'],
  ['西暦と和暦（令和・平成）はどちらを使うべきですか？', 'IT・外資系・一般的な中途転職では西暦（例：2023年4月〜現在）が主流です。いずれを選ぶ場合も書類全体で必ず統一し、混在させないことが重要です。'],
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">中途転職・エンジニア完全対応</span>
    <span class="pill">A4 1〜2枚 逆編年体</span>
    <span class="pill">PDF / Word (.docx) 無料出力</span>
  </div>
  <h1>職務経歴書 無料テンプレート・書き方完全ガイド（エンジニア・ビジネス職対応）</h1>
  <p class="lead">
    BizReach・Wantedly・Green・転職エージェント経由の書類通過率を決めるのは<strong>職務経歴書</strong>の設計です。NoteCV（notecv.com）なら、冒頭4行の「職務要約」から定量実績・技術スタック・自己PRまで整った A4 職務経歴書を登録不要で作成し、ベクター PDF・編集可能な Word（<code>.docx</code>）で無料ダウンロードできます。
  </p>
  <div class="cta-bar">
    <a class="btn" href="/editor?tpl=fg_270_ja_github_shokumu">エンジニア向け職務経歴書を今すぐ作成</a>
    <a class="btn ghost" href="/ja/rirekisho">履歴書・全テンプレート一覧</a>
  </div>
</section>

<section class="card">
  <h2>書類通過率を高める職務経歴書の黄金構成（A4 2枚標準）</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>セクション</th><th>推奨分量</th><th>採用担当者が見るポイント</th></tr></thead>
      <tbody>
        <tr><td><strong>1. 職務要約（サマリー）</strong></td><td class="win">3〜5行（200〜300字）</td><td>キャリア全体の軸・専門領域・代表的な成果を冒頭10秒で把握できるか</td></tr>
        <tr><td><strong>2. 職務経歴（逆編年体）</strong></td><td class="win">A4 の約60%</td><td>最新職歴から順に「担当役割・規模・課題・施策・数値結果」を箇条書きで整理</td></tr>
        <tr><td><strong>3. 活かせる経験・知識・技術</strong></td><td class="win">カテゴリ別箇条書き</td><td>技術スタック（経験年数付き）・マネジメント規模・語学（TOEIC / JLPT）</td></tr>
        <tr><td><strong>4. 自己PR</strong></td><td class="win">1〜2テーマ（各3〜4行）</td><td>抽象的な性格ではなく、再現性のある強み＋具体的な裏付けエピソード</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>日本語 職務経歴書おすすめテンプレート（登録不要・無料）</h2>
  <p>マスター経歴庫（<a href="/master">/master</a>）に一度実績をまとめれば、日系大手向け・スタートアップ向け・外資系英文レジュメをワンクリックで出し分けられます（全 ${TPL_N} 種対応）。</p>
  ${intlTemplateCardsHtml('ja', { useFree: '無料で編集', details: '詳細を見る', atsBadge: '職務経歴書 · A4' })}
</section>`

  return renderIntlSeoPage({
    origin,
    path: '/ja/shokumu-keirekisho',
    lang: 'ja',
    ogLocale: 'ja_JP',
    currency: 'JPY',
    homeHref: '/ja',
    title: '職務経歴書 無料テンプレート・書き方ガイド（PDF/Word・登録不要）| NoteCV',
    desc: '中途転職・ITエンジニア向けの職務経歴書無料テンプレートと書き方ガイド。職務要約・逆編年体・定量実績をA4に美しく整え、PDF・編集可能Word(.docx)を無料出力。',
    navLabels: { templates: 'テンプレート', master: 'マスター経歴庫', guide: '履歴書ガイド', docs: '使い方', cta: '無料で作成' },
    crumbs: [
      { name: 'NoteCV 日本語', url: '/ja' },
      { name: '職務経歴書ガイド・テンプレート', url: '/ja/shokumu-keirekisho' },
    ],
    faqHeading: '職務経歴書に関するよくある質問',
    faqs: FAQS,
    body,
  })
}
