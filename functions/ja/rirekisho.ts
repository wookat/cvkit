import { SITE_METRICS } from '../../shared/siteMetrics'
import { intlTemplateCardsHtml, renderIntlSeoPage } from '../_seo/intlRender'

const TPL_N = SITE_METRICS.templateCount
const JA_N = SITE_METRICS.langCounts.ja

const FAQS: ReadonlyArray<readonly [string, string]> = [
  ['NoteCV の履歴書・職務経歴書テンプレートは無料で PDF / Word 出力できますか？', 'はい。アカウント登録不要でブラウザ上ですぐ編集でき、テキスト選択可能なベクター PDF、PNG、編集可能な Word（.docx）、Markdown を完全無料でダウンロードできます。'],
  ['日本の職務経歴書と外資系向け英文レジュメ（ATS対応）の両方を管理できますか？', 'はい。マスター経歴庫（/master）に経歴を一度記録すれば、日本企業向けの職務経歴書版と外資系向けの英文レジュメ版（US Letter / 写真なし）を同じデータからワンクリックで派生できます。'],
  ['A4 と US Letter の切り替えや1ページ調整は自動でできますか？', 'はい。ワンクリックで A4 / US Letter を切り替えられ、文字サイズや行間もレイアウト崩れなく自動調整できます。'],
  ['証明写真の有無はテンプレートごとに切り替えられますか？', 'はい。日本の履歴書スタイルでは証明写真を表示し、外資系やエンジニア職向けではワンクリックで写真なしレイアウトへ切り替えられます。'],
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">登録不要・完全無料</span>
    <span class="pill">A4 職務経歴書 &amp; 履歴書</span>
    <span class="pill">PDF・Word (.docx) 無料出力</span>
  </div>
  <h1>無料 履歴書・職務経歴書テンプレート作成（登録不要・PDF / Word 出力）</h1>
  <p class="lead">
    NoteCV（notecv.com）は、エンジニア・PM・商社・金融・メーカー・外資系転職まで幅広く使える日本語履歴書・職務経歴書作成ツールです。マスター経歴庫に実績を一度整理しておけば、企業ごとに最適な職務経歴書や英文レジュメをワンクリックで作成し、透かしなしの PDF・編集可能な Word（.docx）を無料でダウンロードできます。
  </p>
  <div class="cta-bar">
    <a class="btn" href="/templates">全 ${TPL_N} 種のテンプレートを見る</a>
    <a class="btn ghost" href="/master">マスター経歴庫を開く</a>
  </div>
</section>

<section class="card">
  <h2>日本語 職務経歴書・履歴書おすすめテンプレート（全 ${JA_N} 種）</h2>
  <p>クリックすると登録不要ですぐ編集画面が開きます。PDF / Word の書き出しも無料です。</p>
  ${intlTemplateCardsHtml('ja', { useFree: '無料で使う', details: '詳細', atsBadge: '日本語 · ATS' })}
</section>

<section class="card">
  <h2>履歴書・職務経歴書・外資系英文レジュメの違いと使い分け</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>書類タイプ</th><th>主な用途</th><th>推奨フォーマット</th><th>NoteCV での強み</th></tr></thead>
      <tbody>
        <tr><td><strong>履歴書（Rirekisho）</strong></td><td>新卒・中途の基本プロフィール確認</td><td class="win">A4 1〜2枚・証明写真あり</td><td>フォーム入力で整った余白を自動維持</td></tr>
        <tr><td><strong>職務経歴書（Shokumu Keirekisho）</strong></td><td>中途採用での実務経験・定量成果アピール</td><td class="win">A4 1〜2枚・逆編年体 / キャリア式</td><td>マスター経歴庫から応募職種別に実績を分岐抽出</td></tr>
        <tr><td><strong>外資系 英文レジュメ（ATS CV）</strong></td><td>外資系IT・グローバル企業・海外就職</td><td class="win">US Letter / A4・写真なし・単一カラム</td><td>日英テンプレートをワンクリック切替＋ATS診断</td></tr>
      </tbody>
    </table>
  </div>
</section>`

  return renderIntlSeoPage({
    origin,
    path: '/ja/rirekisho',
    lang: 'ja',
    ogLocale: 'ja_JP',
    currency: 'JPY',
    homeHref: '/ja',
    title: '無料 履歴書・職務経歴書テンプレート（登録不要・PDF/Word）| NoteCV',
    desc: '登録不要で使える日本語の履歴書・職務経歴書無料テンプレート。マスター経歴庫で企業別に最適化し、ATS対応のPDF・編集可能なWord(.docx)を無料ダウンロード。',
    navLabels: { templates: 'テンプレート', master: 'マスター経歴庫', guide: '履歴書ガイド', docs: '使い方', cta: '無料で作成' },
    crumbs: [
      { name: 'NoteCV 日本語', url: '/ja' },
      { name: '履歴書・職務経歴書テンプレート', url: '/ja/rirekisho' },
    ],
    faqHeading: 'よくある質問',
    faqs: FAQS,
    body,
  })
}
