export const metadata = { title: "개인정보 안내 · IT 처방전" };
export default function Page() {
  return (
    <main className="mx-auto max-w-[760px] px-5 py-12 leading-8">
      <h1 className="text-4xl">개인정보 안내 (초안)</h1>
      <p className="mt-2 text-warn">이 문서는 변호사 검토 전 초안입니다. 서비스 공개 전에 확정해야 합니다.</p>
      <h2 className="mt-8 text-2xl">설문 답변</h2><p>역할, 인원, 선택한 항목 등 설문 답변은 이 브라우저의 세션 저장소에만 있고 서버에 저장하지 않습니다. 카드 상세에서 맞춤 문장을 만들 때만 인원 구간, 지출 수준, 사업 모델, 기술 인력, 단계 관계를 서버로 보냅니다.</p>
      <h2 className="mt-8 text-2xl">이메일 수집</h2><p>이메일을 직접 입력해 제출할 때만 저장합니다. 수집 항목: 이메일, 동의 시각, 판정 단계, 1순위 병목 코드, 제출한 카드 ID, 역할 코드, (선택) 광고성 정보 수신 동의 여부. 목적: 실행 체크리스트 발송. 보관 기간: [확정 필요].</p>
      <h2 className="mt-8 text-2xl">AI 이용 안내</h2><p>카드 상세의 사례 요약과 적용 문장 일부는 생성형 AI가 작성하며, “AI가 작성” 표시가 붙습니다. 숫자는 사례 자료와 대조하고, 맞지 않으면 사람이 쓴 문장으로 바꿉니다.</p>
      <h2 className="mt-8 text-2xl">국외 이전</h2><p>문장 생성에 외부 AI 서비스를 쓰는 경우 위 항목이 해외 서버에서 처리될 수 있습니다. 실제 사업자와 이전 국가를 확정해 이곳에 적어야 합니다. [확정 필요]</p>
    </main>
  );
}
