import { SITE_METRICS } from '../../shared/siteMetrics'
import { intlTemplateCardsHtml, renderIntlSeoPage } from '../_seo/intlRender'

const TPL_N = SITE_METRICS.templateCount

const FAQS: ReadonlyArray<readonly [string, string]> = [
  ['판교 IT 기업·스타트업 경력기술서는 어떤 구조가 가장 좋나요?', '핵심 역량 요약(3~4줄) → 회사별 주요 프로젝트(문제 상황 → 기술적 의사결정·트레이드오프 → 수치화된 성과) → 기술 스택 & 트러블슈팅 순으로 A4 2페이지 이내에 밀도 있게 정리하는 것이 가장 통과율이 높습니다.'],
  ['경력기술서에 증명사진이나 주민번호·가족사항을 넣어야 하나요?', '아니요. 한국 블라인드 채용법 및 IT·스타트업(원티드·리멤버·그리팅) 기준에서는 사진, 나이, 가족사항을 제외하고 프로젝트 기여도와 수치 성과에 집중하는 것이 표준입니다.'],
  ['GitHub, Velog, 포트폴리오 링크를 깔끔하게 넣을 수 있나요?', '네. NoteCV는 :github: :velog: :linkedin: 등 벡터 아이콘 단축어와 원클릭 링크를 지원하며, PDF 내보내기 시 모든 링크가 그대로 클릭 가능하게 유지됩니다.'],
  ['무료로 PDF와 편집 가능한 Word(.docx)를 저장할 수 있나요?', '네. 회원가입 없이 즉시 편집하고 워터마크 없는 벡터 PDF, Word(.docx), PNG, Markdown을 무료로 다운로드할 수 있습니다.'],
]

export const onRequestGet: PagesFunction = async context => {
  const origin = new URL(context.request.url).origin
  const body = `
<section class="hero">
  <div class="pill-row">
    <span class="pill">판교 IT · 경력직 이직 표준</span>
    <span class="pill">A4 2페이지 경력기술서</span>
    <span class="pill">PDF · Word (.docx) 무료 저장</span>
  </div>
  <h1>경력기술서 무료 양식·작성 가이드 (개발자·PM·데이터 경력직 표준)</h1>
  <p class="lead">
    서류 합격과 기술 면접의 질을 좌우하는 핵심은 <strong>경력기술서</strong>입니다. 단순 업무 나열 대신 <strong>문제 정의 → 해결 전략 및 기술적 트레이드오프 → 정량 지표(지연시간·비용·매출)</strong> 구조로 깔끔한 A4 경력기술서를 작성하고, 회원가입 없이 무료 PDF·Word(<code>.docx</code>)로 저장하세요.
  </p>
  <div class="cta-bar">
    <a class="btn" href="/editor?tpl=fg_271_ko_pangyo_career_2p">판교 2페이지 경력기술서 바로 쓰기</a>
    <a class="btn ghost" href="/ko/resume-templates">한국어 이력서 전체 보기</a>
  </div>
</section>

<section class="card">
  <h2>면접관이 바로 질문하고 싶어지는 경력기술서 4단 프레임워크</h2>
  <div class="tbl-wrap">
    <table class="tbl">
      <thead><tr><th>구성 요소</th><th>작성 핵심</th><th>피해야 할 표현</th></tr></thead>
      <tbody>
        <tr><td><strong>1. 한 줄 요약 &amp; 핵심 역량</strong></td><td class="win">연차, 도메인 강점, 대표 수치 성과 3가지 압축</td><td>“열정적이고 성실한 개발자입니다”</td></tr>
        <tr><td><strong>2. 프로젝트별 문제 &amp; 가설</strong></td><td class="win">트래픽 규모, 병목 지표, 비즈니스 제약 조건 명시</td><td>“신규 기능 개발 및 유지보수 담당”</td></tr>
        <tr><td><strong>3. 기술 선택 &amp; 트레이드오프</strong></td><td class="win">왜 A 대신 B 아키텍처를 택했는지 근거 서술</td><td>기술 키워드만 쉼표로 나열</td></tr>
        <tr><td><strong>4. 검증된 정량 성과</strong></td><td class="win">P99 -72%, 월 AWS 비용 38% 절감, 전환율 +6.4%p</td><td>“성능을 크게 개선함” (수치 누락)</td></tr>
      </tbody>
    </table>
  </div>
</section>

<section class="card">
  <h2>한국어 경력기술서·이력서 추천 템플릿 (전체 ${TPL_N}종 중)</h2>
  <p>마스터 경력함(<a href="/master">/master</a>)에 모든 프로젝트 히스토리를 저장해 두면 지원 공고(JD)마다 핵심 프로젝트만 골라 원클릭 파생할 수 있습니다.</p>
  ${intlTemplateCardsHtml('ko', { useFree: '무료로 쓰기', details: '자세히', atsBadge: '경력기술서 · A4' })}
</section>`

  return renderIntlSeoPage({
    origin,
    path: '/ko/career-description',
    lang: 'ko',
    ogLocale: 'ko_KR',
    currency: 'KRW',
    homeHref: '/ko',
    title: '경력기술서 무료 양식·작성법 (판교 IT·개발자·PM · PDF/Word) | NoteCV',
    desc: '개발자·PM·경력직을 위한 무료 경력기술서 양식 및 작성 가이드. 트러블슈팅·정량 성과 중심의 A4 2페이지 경력기술서를 회원가입 없이 PDF와 Word(.docx)로 무료 저장하세요.',
    navLabels: { templates: '템플릿', master: '마스터 경력함', guide: '이력서 가이드', docs: '사용 가이드', cta: '무료 시작' },
    crumbs: [
      { name: 'NoteCV 한국어', url: '/ko' },
      { name: '경력기술서 양식·가이드', url: '/ko/career-description' },
    ],
    faqHeading: '경력기술서 자주 묻는 질문',
    faqs: FAQS,
    body,
  })
}
