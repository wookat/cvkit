import { SITE_METRICS } from '../../shared/siteMetrics'
import { intlTemplateCardsHtml, renderIntlSeoPage } from '../_seo/intlRender'

const TPL_N = SITE_METRICS.templateCount
const KO_N = SITE_METRICS.langCounts.ko

const FAQS: ReadonlyArray<readonly [string, string]> = [
  ['NoteCV 이력서 템플릿은 회원가입 없이 PDF와 Word로 무료 저장할 수 있나요?', '네. 로그인이나 카드 등록 없이 바로 편집하고, 텍스트 선택이 가능한 벡터 PDF, PNG, 편집 가능한 Word(.docx), Markdown을 무료로 다운로드할 수 있습니다.'],
  ['개발자·PM·해외 취업용 영문 이력서도 함께 관리할 수 있나요?', '네. 마스터 경력함(/master)에 모든 프로젝트와 경력을 한 번 정리해 두면, 국문 경력기술서와 해외 기업용 영문 ATS 이력서(US Letter / 사진 없음)를 원클릭으로 생성할 수 있습니다.'],
  ['채용 시스템(ATS)이나 원티드·링크드인 PDF 제출에 문제가 없나요?', '네. 이미지가 아닌 선형 벡터 텍스트 레이어로 출력되며, 지원 공고(JD) 키워드 매칭 점검 기능도 내장되어 있습니다.'],
  ['한글이나 Word로 직접 편집하는 것보다 어떤 점이 좋나요?', `한 줄만 추가해도 페이지가 밀리는 수동 편집과 달리, 자동 여백 균형과 ${TPL_N}개 템플릿 원클릭 전환으로 깔끔한 1~2페이지 이력서를 몇 분 만에 완성할 수 있습니다.`],
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">회원가입 불필요 · 무료</span>
    <span class="pill">국문 경력기술서 &amp; 영문 ATS</span>
    <span class="pill">PDF · Word (.docx) 무료 저장</span>
  </div>
  <h1>무료 이력서·경력기술서 템플릿 (ATS 호환 · PDF &amp; Word 무료 다운로드)</h1>
  <p class="lead">
    NoteCV(notecv.com)는 개발자, 게임, 반도체, 프로덕트, 마케팅 및 해외 취업 지원자를 위한 무료 온라인 이력서·마스터 경력함 스튜디오입니다. 경력은 한 번만 기록하고 지원 직무마다 원클릭으로 맞춤 이력서를 조합해 텍스트 선택 가능한 PDF와 편집 가능한 Word(.docx)로 무료 저장하세요.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/templates">${TPL_N}개 전체 템플릿 보기</a>
    <a class="btn ghost" href="/master">마스터 경력함 열기</a>
  </div>
</section>

<section class="card">
  <h2>한국어 추천 이력서·경력기술서 템플릿 (${KO_N}종)</h2>
  <p>원하는 템플릿을 클릭하면 로그인 없이 즉시 편집하고 무료로 PDF / Word를 내려받을 수 있습니다.</p>
  ${intlTemplateCardsHtml('ko', { useFree: '무료 사용', details: '자세히', atsBadge: '한국어 · ATS' })}
</section>

<section class="card">
  <h2>국문 경력기술서 vs 해외 영문 ATS 이력서 핵심 기준</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>구분</th><th>권장 용지</th><th>사진·개인정보</th><th>NoteCV 지원 기능</th></tr></thead>
      <tbody>
        <tr><td><strong>국내 IT·스타트업 경력기술서</strong></td><td class="win">A4 (1~2페이지)</td><td>선택 사항 (성과·임팩트 중심)</td><td>프로젝트 수치 강조 + 1페이지 자동 여백 조정</td></tr>
        <tr><td><strong>국내 대기업·공채 이력서</strong></td><td class="win">A4</td><td>증명사진 포함 가능</td><td>사진 영역 원클릭 표시/숨김 및 학력·자격 블록</td></tr>
        <tr><td><strong>미국·글로벌 영문 ATS 이력서</strong></td><td class="win">US Letter / A4</td><td>사진·나이 제외 (ATS 표준)</td><td>6개 언어 템플릿 전환 + 실시간 JD 키워드 진단</td></tr>
      </tbody>
    </table>
  </div>
</section>`

  return renderIntlSeoPage({
    origin,
    path: '/ko/resume-templates',
    lang: 'ko',
    ogLocale: 'ko_KR',
    currency: 'KRW',
    homeHref: '/ko',
    title: '무료 이력서·경력기술서 템플릿 (ATS · PDF/Word) | NoteCV',
    desc: '회원가입 없이 바로 편집하는 한국어 무료 이력서·경력기술서 템플릿. 마스터 경력함으로 직무별 버전을 관리하고 ATS 호환 PDF와 Word(.docx)를 무료 저장하세요.',
    navLabels: { templates: '템플릿', master: '마스터 경력함', guide: '이력서 가이드', docs: '사용 가이드', cta: '무료 시작' },
    crumbs: [
      { name: 'NoteCV 한국어', url: '/ko' },
      { name: '한국어 이력서 템플릿', url: '/ko/resume-templates' },
    ],
    faqHeading: '자주 묻는 질문',
    faqs: FAQS,
    body,
  })
}
