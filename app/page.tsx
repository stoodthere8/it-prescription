import Link from "next/link";
import CaseRoadmap from "@/components/CaseRoadmap";

export default function Landing() {
  const steps = [["질문에 답하기", "역할과 회사 정보, 최근 겪은 일을 고릅니다."], ["병목 확인", "답변 수를 규칙대로 세어 1순위·2순위를 보여 줍니다."], ["사례 읽기", "비슷한 회사의 사례와 적용 방법을 봅니다."]];
  return (
    <main className="mx-auto max-w-[1200px] px-5 py-12 md:px-16 md:py-16">
      <div className="grid items-center gap-12 md:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-6">
          <p className="font-mono text-sm font-medium">5분 안에 끝나는 IT 점검 (예상 소요 시간)</p>
          <h1 className="text-5xl leading-[1.2] md:text-6xl">우리 회사의 IT 병목,<br />비슷한 회사는<br />어떻게 풀었을까?</h1>
          <p className="max-w-xl text-lg leading-8 text-mute">몇 가지 질문에 답하면 지금 단계에서 가장 막히기 쉬운 곳과, 규모가 비슷한 회사의 사례를 보여 드립니다.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/survey" className="btn">진단 시작하기</Link>
            <span className="font-mono text-sm">회원가입 없이 이용</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {["3단계 성장 경로", "10가지 병목 유형", "12장의 사례 카드"].map((t) => <span key={t} className="chip bg-limetint">{t}</span>)}
          </div>
          <p className="text-sm text-mute">답변은 이 브라우저 안에만 저장되고 서버로 보내지 않습니다. 이메일은 직접 입력해 제출할 때만 저장됩니다.</p>
        </div>
        <svg viewBox="0 0 520 420" role="img" aria-label="세 단계 성장 경로와 처방전 카드를 추상화한 일러스트" className="w-full">
          <rect width="520" height="420" rx="20" fill="#ECECE8" /><path d="M60 330h400" stroke="#03061C" strokeWidth="4" strokeLinecap="round" />
          <circle cx="110" cy="330" r="18" fill="#fff" stroke="#03061C" strokeWidth="4" /><circle cx="260" cy="330" r="18" fill="#03061C" /><circle cx="410" cy="330" r="18" fill="#fff" stroke="#03061C" strokeWidth="4" />
          <rect x="80" y="250" width="60" height="50" rx="8" fill="#DADAD6" /><rect x="230" y="200" width="60" height="100" rx="8" fill="#3C1A47" /><rect x="380" y="130" width="60" height="170" rx="8" fill="#B6FF00" />
          <rect x="150" y="50" width="220" height="110" rx="14" fill="#fff" stroke="#03061C" strokeWidth="3" /><rect x="172" y="74" width="100" height="10" rx="5" fill="#03061C" /><rect x="172" y="98" width="170" height="8" rx="4" fill="#DADAD6" /><rect x="172" y="116" width="140" height="8" rx="4" fill="#DADAD6" />
          <circle cx="334" cy="82" r="14" fill="#03061C" /><path d="M328 82l4 4 8-9" stroke="#B6FF00" strokeWidth="3" fill="none" strokeLinecap="round" />
          <rect x="222" y="356" width="76" height="28" rx="14" fill="#3C1A47" /><text x="260" y="375" textAnchor="middle" fontSize="13" fill="#fff">지금 여기</text>
        </svg>
      </div>
      <ol className="mt-12 grid gap-4 md:grid-cols-3">
        {steps.map(([t, d], i) => (
          <li key={t} className="flex flex-col gap-2 rounded-xl border border-line bg-white p-5">
            <span className="font-mono text-sm">0{i + 1}</span><b className="text-lg">{t}</b><p className="text-[15px] leading-6 text-mute">{d}</p>
          </li>
        ))}
      </ol>
      <CaseRoadmap />
    </main>
  );
}
