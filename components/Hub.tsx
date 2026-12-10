"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cards, cases, signals, cardsOfStage } from "@/lib/data";
import { rankBottlenecks, rankCases, relationOf, tally, tieBreak } from "@/lib/engine";
import { CaseItem } from "@/components/CaseRoadmap";
import { loadAnswers } from "@/lib/session";
import { STAGES } from "@/lib/stages";
import type { Answers, Card, Stage } from "@/lib/types";

const ST: Stage[] = [1, 2, 3];

export default function Hub() {
  const router = useRouter();
  const qs = useSearchParams();
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { setAnswers(loadAnswers()); setReady(true); }, []);

  const current: Stage | null = answers?.stage ?? null;
  const qStage = Number(qs.get("stage"));
  const stage: Stage = (ST.includes(qStage as Stage) ? qStage : current ?? 2) as Stage;
  const counts = useMemo(() => (answers ? tally(answers.signals, signals) : null), [answers]);
  const { primary, secondary } = useMemo(() => (counts ? rankBottlenecks(counts, cards) : { primary: null, secondary: null }), [counts]);

  const go = useCallback((s: Stage) => router.replace(`/hub?stage=${s}`, { scroll: false }), [router]);
  const barRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const programmatic = useRef(false);

  useEffect(() => {
    const n = nodeRefs.current[stage];
    if (!n) return;
    programmatic.current = true;
    n.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    const t = setTimeout(() => (programmatic.current = false), 500);
    return () => clearTimeout(t);
  }, [stage, ready]);

  // 스와이프·드래그·스크롤로 이동하면 가운데에 온 단계로 바꾼다
  const onScroll = () => {
    if (programmatic.current) return;
    const bar = barRef.current; if (!bar) return;
    clearTimeout((onScroll as unknown as { t?: ReturnType<typeof setTimeout> }).t);
    (onScroll as unknown as { t?: ReturnType<typeof setTimeout> }).t = setTimeout(() => {
      const mid = bar.scrollLeft + bar.clientWidth / 2;
      let best: Stage = stage, d = Infinity;
      for (const s of ST) { const n = nodeRefs.current[s]; if (!n) continue; const c = n.offsetLeft + n.offsetWidth / 2; if (Math.abs(c - mid) < d) { d = Math.abs(c - mid); best = s; } }
      if (best !== stage) go(best);
    }, 140);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" && stage < 3) { e.preventDefault(); go((stage + 1) as Stage); }
    if (e.key === "ArrowLeft" && stage > 1) { e.preventDefault(); go((stage - 1) as Stage); }
  };

  const isCurrent = current === stage;
  const stageCards = cardsOfStage(stage);
  const mineIds = isCurrent ? ([primary, secondary].filter((id) => id && (counts?.[id] ?? 0) > 0) as string[]) : [];
  const mine = mineIds.map((id) => stageCards.find((c) => c.id === id)).filter(Boolean) as Card[];
  const others = stageCards.filter((c) => !mineIds.includes(c.id));
  const secPattern = secondary ? cards.find((k) => k.id === secondary)?.pattern ?? null : null;
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const caseButton = (c: Card) => {
    const all = cases.filter((x) => x.cardId === c.id);
    if (all.length === 0) return <p className="rounded-lg bg-white/70 p-3 text-sm text-mute">이 병목의 사례는 아직 준비 중입니다.</p>;
    const shown = (answers ? rankCases({ headcount: answers.headcount, customer: answers.customer, secondaryPattern: secPattern }, all).map((r) => r.case) : [...all].sort(tieBreak)).slice(0, 3);
    const on = !!open[c.id];
    return (
      <div className="flex flex-col gap-3">
        <button type="button" aria-expanded={on} onClick={() => setOpen((o) => ({ ...o, [c.id]: !on }))} className="btn-ghost !min-h-[48px] self-start bg-white">
          {on ? "사례 접기" : `${all.length}건의 사례 확인하기`}
        </button>
        {on && (
          <>
            <p className="text-sm text-mute">{answers ? `우리 회사와 규모·사업 모델이 가까운 순서로 ${shown.length}건을 먼저 보여 드려요.` : `대표 사례 ${shown.length}건을 먼저 보여 드려요.`}</p>
            <ul className="grid gap-3 lg:grid-cols-3">{shown.map((x) => <CaseItem key={x.id} c={x} />)}</ul>
            <Link href={`/card/${c.id}?from=${stage}`} className="font-mono text-sm font-bold underline">이 병목의 사례 {all.length}건 전체와 해결 순서 보기 →</Link>
          </>
        )}
      </div>
    );
  };

  return (
    <main className="mx-auto max-w-[1200px] px-5 py-10 md:px-16 md:py-12">
      <section aria-labelledby="sum" className="rounded-2xl bg-[#EFE7F4] p-6 md:px-8">
        {answers && current ? (
          <>
            <h1 id="sum" className="text-3xl leading-tight md:text-4xl">
              <span className="block font-mono text-sm font-bold text-violet">진단 결과</span>
              <span className="mt-2 block text-[25px] font-normal md:text-[31px]">귀사는 지금 <b>스타트업 성장 로드맵</b><sup className="text-[0.55em]">1)</sup>의</span>
              <span className="block"><b className="text-violet md:text-[41px]">{current}단계 · {STAGES[current].name}</b><span className="font-normal">에</span> <span className="text-[25px] font-normal md:text-[31px]">위치해 있습니다</span></span>
            </h1>
          </>
        ) : (
          <>
            <p className="font-mono text-sm text-mute">전체 보기</p>
            <h1 id="sum" className="mt-2 text-3xl leading-tight md:text-4xl">성장 단계별 병목 패턴 12개</h1>
            <div className="mt-3 rounded-xl bg-limetint p-5">설문 없이 둘러보는 중입니다. <Link href="/survey" className="font-bold underline">설문으로 내 상황에 맞춰 보기</Link></div>
          </>
        )}

        <div role="tablist" aria-label="성장 단계" onKeyDown={onKey} className="relative mt-6 flex">
          <div aria-hidden className="absolute left-[4%] right-[2%] top-[64px] h-1 rounded-full bg-ink" />
          <div aria-hidden className="absolute right-[calc(2%-6px)] top-[58px] h-0 w-0 border-y-8 border-l-[14px] border-y-transparent border-l-ink" />
          {ST.map((s) => {
            const here = relationOf(current, s) === "current"; const on = s === stage;
            return (
              <button key={s} ref={(el) => { nodeRefs.current[s] = el; }} role="tab" aria-selected={on} tabIndex={on ? 0 : -1} onClick={() => go(s)} className="flex flex-1 flex-col items-center text-center">
                <span className={`h-9 text-lg leading-9 md:text-2xl ${here ? "font-black text-violet" : "font-bold"}`}>{s}단계 {STAGES[s].name}</span>
                <span aria-hidden className={`relative z-10 mt-3 h-9 w-9 rounded-full border-[6px] border-ink ${here ? "bg-lime" : "bg-white"} ${on ? "ring-4 ring-violet/30" : ""}`} />
              </button>
            );
          })}
        </div>

        {answers && current && (
          <>
            <div aria-hidden className="mx-auto mt-3 h-[26px] w-1 bg-violet" />
            <div className="relative rounded-2xl border-2 border-violet bg-white p-5 md:p-6">
              <span aria-hidden className="absolute -top-[9px] left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-l-2 border-t-2 border-violet bg-white" />
              <p className="text-lg leading-8 text-violet">{STAGES[current].intro}</p>
              <p className="mt-3 text-lg leading-8 text-violet">{STAGES[current].bottleneck}</p>
            </div>
            <p className="mt-4 text-[13px] leading-5 text-mute">
              <span className="text-violet">1)</span> 출처: 스타트업 소프트웨어 엔지니어링 라이프사이클 연구(Klotins 외, <a className="underline" href="https://arxiv.org/html/2312.07106v1">arXiv:2312.07106</a>)를 바탕으로 한 인셉션·안정화·성장 구분. 단계별 과제는 <a className="underline" href="https://www.hbs.edu/ris/Publication%20Files/26-090_96f92aa0-37d9-4789-beaa-5c0cb87a4032.pdf">하버드 비즈니스 스쿨 AI-Native 기업 연구</a>와 <a className="underline" href="https://resources.rework.com/libraries/ai-startup-growth/what-is-an-ai-native-startup">Rework</a> 자료를 참고했습니다.
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="panel" className="mt-10" role="tabpanel">
        <h2 id="panel" className="sr-only">{stage}단계 {STAGES[stage].name}의 병목 패턴</h2>
        <p className="leading-7">{STAGES[stage].mission} {STAGES[stage].challenge}</p>
        <p className="mt-1 text-sm text-mute">AI 특화 과제: {STAGES[stage].ai}</p>

        {isCurrent && answers && (
          <>
            <p className="mt-6 leading-7">설문 단계에서 고르신 각 답변을 가중치와 유사도 알고리즘으로 분석한 결과를 바탕으로 한 현재 상태 진단은 다음과 같습니다.</p>
            <h3 className="mt-6 text-xl">현재 우리 회사 병목</h3>
            {mine.length === 0 && <p className="mt-3 rounded-xl bg-sand p-4 leading-7">고른 문제 상황이 없어 특정 병목을 짚지 못했습니다. 아래 패턴을 훑어보세요.</p>}
            <ul className="mt-4 flex flex-col gap-4">
              {mine.map((c) => (
                <li key={c.id} className="rounded-2xl bg-[#EFE7F4] p-5 md:p-6">
                  <span className="chip bg-violet text-white">현재 우리 회사 병목 · {c.id === primary ? "1순위" : "2순위"}</span>
                  <h4 className="mt-3 text-2xl leading-8">{c.title}</h4>
                  <div className="mt-4 grid items-stretch gap-3 md:grid-cols-[1fr_auto_1.3fr]">
                    <div className="rounded-xl bg-white p-4"><p className="font-mono text-xs text-mute">왜 막히나 (원인)</p><p className="mt-1 leading-7">{c.symptom}</p><p className="mt-2 text-sm leading-6 text-warn">그대로 두면: {c.risk}</p></div>
                    <span aria-hidden className="self-center text-2xl font-black max-md:rotate-90 max-md:justify-self-center">→</span>
                    <div className="rounded-xl bg-limetint p-4"><p className="font-mono text-xs text-mute">그래서 이렇게 풀어요 (해결)</p><ol className="mt-1 list-decimal pl-5 leading-7">{c.actions.map((a) => <li key={a}>{a}</li>)}</ol>{c.donts[0] && <p className="mt-2 text-sm leading-6 text-mute">피할 것: {c.donts[0]}</p>}</div>
                  </div>
                  <div className="mt-4">{caseButton(c)}</div>
                </li>
              ))}
            </ul>
            <h3 className="mt-10 text-xl">{STAGES[stage].name} 단계의 다른 병목 패턴</h3>
          </>
        )}

        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {(isCurrent && answers ? others : stageCards).map((c) => (
            <li key={c.id} className="flex flex-col gap-3 rounded-2xl bg-sand p-5">
              <b className="text-xl leading-7">{c.title}</b>
              <p className="leading-7">{c.oneLiner}</p>
              <p className="text-[15px] leading-7"><span className="font-mono text-xs text-mute">이런 모습으로 나타나요</span><br />{c.symptom}</p>
              <p className="text-[15px] leading-7"><span className="font-mono text-xs text-mute">방치하면</span><br />{c.risk}</p>
              {caseButton(c)}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
