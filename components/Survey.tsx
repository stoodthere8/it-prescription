"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { cards, signals } from "@/lib/data";
import { signalsFor } from "@/lib/engine";
import { saveAnswers } from "@/lib/session";
import { BANDS, ROLE_INTRO, ROLE_MODE, SPEND_OPTIONS, STAGE_OPTIONS } from "@/lib/stages";
import type { Answers, Band, Customer, Role, Spend, Stage, Tech } from "@/lib/types";

type Draft = Partial<Omit<Answers, "signals">> & { signals: string[] };
const STEPS = ["role", "headcount", "stage", "spend", "customer", "signals", "tech"] as const;

function Choice({ on, onClick, children, sub }: { on: boolean; onClick: () => void; children: React.ReactNode; sub?: string }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick}
      className={`flex min-h-[56px] w-full flex-col items-start justify-center rounded-xl border-2 px-5 py-3 text-left text-[17px] ${on ? "border-ink bg-limetint font-bold" : "border-line bg-white"}`}>
      <span>{on ? "✔ " : ""}{children}</span>{sub && <span className="text-sm font-normal text-mute">{sub}</span>}
    </button>
  );
}

export default function Survey() {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [a, setA] = useState<Draft>({ signals: [] });
  const step = STEPS[i];
  const set = (p: Partial<Draft>) => setA((x) => ({ ...x, ...p }));
  const list = useMemo(() => (a.role && a.stage ? signalsFor(a.role, a.stage, signals, cards) : []), [a.role, a.stage]);
  const canNext = step === "role" ? !!a.role : step === "headcount" ? !!a.headcount : step === "stage" ? !!a.stage : step === "spend" ? !!a.spend : step === "customer" ? !!a.customer : step === "tech" ? !!a.tech : true;

  const finish = (tech: Tech) => {
    const done: Answers = { role: a.role as Role, headcount: a.headcount as Band, stage: a.stage as Stage, spend: a.spend as Spend, customer: a.customer as Customer, signals: a.signals, tech };
    saveAnswers(done);
    router.push(`/hub?stage=${done.stage}`);
  };
  const next = () => (step === "tech" ? finish(a.tech as Tech) : setI(i + 1));
  const title: Record<(typeof STEPS)[number], string> = {
    role: "지금 어떤 입장에서 답하시나요?", headcount: "함께 일하는 인원은 몇 명인가요?", stage: "지금 회사는 어디에 가깝나요?",
    spend: "월 IT·클라우드·AI 사용료는 어느 정도인가요?", customer: "주요 고객은 누구인가요?",
    signals: a.role ? ROLE_INTRO[a.role].q5 : "", tech: "기술 담당 인력은 어떤 상황인가요?",
  };

  return (
    <main className="mx-auto max-w-[900px] px-5 py-10 md:py-14">
      <div className="flex flex-col gap-5">
        <div role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={i + 1} aria-label="진행 상황" className="h-2 rounded bg-line"><div className="h-2 rounded bg-ink" style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} /></div>
        <p className="font-mono text-sm text-mute">질문 {i + 1} / {STEPS.length}{step === "signals" && " · 해당하는 것을 모두 고르세요 (여러 개 가능)"}</p>
        <h1 className="text-3xl leading-tight md:text-4xl" tabIndex={-1}>{title[step]}</h1>
        {step === "signals" && a.role && <p className="text-mute">{ROLE_INTRO[a.role].sub}</p>}

        <div role={step === "signals" ? "group" : "radiogroup"} aria-label={title[step]} className="flex flex-col gap-3">
          {step === "role" && (["C레벨", "현업 실무자", "IT 담당자"] as Role[]).map((r) => (
            <Choice key={r} on={a.role === r} onClick={() => set({ role: r, signals: [] })} sub={ROLE_MODE[r] === "기술형" ? "시스템·기술 용어로 묻습니다" : "현장에서 겪는 상황으로 묻습니다"}>{r}</Choice>))}
          {step === "headcount" && BANDS.map((b) => <Choice key={b} on={a.headcount === b} onClick={() => set({ headcount: b })}>{b}명</Choice>)}
          {step === "stage" && STAGE_OPTIONS.map((o) => <Choice key={o.v} on={a.stage === o.v} onClick={() => set({ stage: o.v as Stage, signals: [] })}>{o.label}</Choice>)}
          {step === "spend" && SPEND_OPTIONS.map((o) => <Choice key={o.v} on={a.spend === o.v} onClick={() => set({ spend: o.v as Spend })} sub={o.hint}>{o.label}</Choice>)}
          {step === "customer" && (["기업", "개인", "둘 다"] as Customer[]).map((c) => <Choice key={c} on={a.customer === c} onClick={() => set({ customer: c })}>{c}</Choice>)}
          {step === "tech" && (["없음", "외주", "1~2명", "3명 이상"] as Tech[]).map((t) => <Choice key={t} on={a.tech === t} onClick={() => set({ tech: t })}>{t}</Choice>)}
          {step === "signals" && list.map((s) => {
            const on = a.signals.includes(s.id);
            return (
              <label key={s.id} className={`flex min-h-[56px] cursor-pointer items-center gap-4 rounded-xl border-2 px-5 py-3 text-[17px] leading-7 ${on ? "border-ink bg-limetint" : "border-line bg-white"}`}>
                <input type="checkbox" className="h-6 w-6 accent-ink" checked={on} onChange={() => set({ signals: on ? a.signals.filter((x) => x !== s.id) : [...a.signals, s.id] })} />
                {s.text}
              </label>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button type="button" className="btn" disabled={!canNext} onClick={next}>
            {step === "tech" ? "결과 보기" : step === "signals" && a.signals.length === 0 ? "고른 것 없이 다음" : step === "signals" ? `다음 (${a.signals.length}개 선택)` : "다음"}
          </button>
          {i > 0 && <button type="button" className="btn-ghost" onClick={() => setI(i - 1)}>이전</button>}
        </div>
        <p className="text-sm text-mute">답변은 이 브라우저 안에만 저장되며 서버로 보내지 않습니다.</p>
      </div>
    </main>
  );
}
