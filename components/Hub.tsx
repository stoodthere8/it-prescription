"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cards, getCard, signals, cardsOfStage } from "@/lib/data";
import { RELATION_LABEL, rankBottlenecks, relationOf, sortCards, tally } from "@/lib/engine";
import CaseRoadmap from "@/components/CaseRoadmap";
import { loadAnswers } from "@/lib/session";
import { STAGES } from "@/lib/stages";
import type { Answers, Stage } from "@/lib/types";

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
  const grid = sortCards(cardsOfStage(stage), counts, isCurrent);
  const primaryCard = primary ? getCard(primary) : null;
  const bandCard = primaryCard ?? (current ? cardsOfStage(current)[0] : null);

  return (
    <main className="mx-auto max-w-[1200px] px-5 py-10 md:px-16 md:py-12">
      <section aria-labelledby="sum" className="flex flex-col gap-4">
        <p className="font-mono text-sm text-mute">{answers ? "진단 결과" : "전체 보기"}</p>
        {answers && current ? (
          <>
            <h1 id="sum" className="text-3xl leading-tight md:text-4xl">지금 {current}단계 · {STAGES[current].name}</h1>
            <div className="rounded-xl bg-limetint p-5">
              {primaryCard ? (
                <>
                  <p className="font-mono text-xs">1순위 병목{secondary ? " · 2순위는 아래 “내 고민” 카드" : ""}</p>
                  <p className="mt-1 text-xl font-bold">{primaryCard.title}</p>
                  <p className="mt-2 leading-7">방치하면: {primaryCard.risk}</p>
                  <p className="mt-2 text-sm text-mute">고르신 답변 {answers.signals.length}개를 규칙에 따라 센 결과입니다.</p>
                </>
              ) : (
                <>
                  <p className="text-lg font-bold">고른 항목이 없어 순서는 기본 순서로 보여 드려요</p>
                  {bandCard && <p className="mt-2 leading-7">이 단계에서 자주 생기는 일: {bandCard.risk}</p>}
                </>
              )}
            </div>
          </>
        ) : (
          <>
            <h1 id="sum" className="text-3xl leading-tight md:text-4xl">단계별 병목 카드 12장</h1>
            <div className="rounded-xl bg-limetint p-5">설문 없이 둘러보는 중입니다. <Link href="/survey" className="font-bold underline">설문으로 내 상황에 맞춰 보기</Link></div>
          </>
        )}
      </section>

      <section aria-label="단계 선택" className="mt-8" onKeyDown={onKey}>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="이전 단계" disabled={stage === 1} onClick={() => go((stage - 1) as Stage)} className="btn-ghost !min-h-[48px] !px-4 disabled:opacity-30">◀</button>
          <div ref={barRef} onScroll={onScroll} className="flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto pb-2" role="tablist" aria-label="성장 단계">
            {ST.map((s) => {
              const rel = relationOf(current, s); const on = s === stage;
              return (
                <button key={s} ref={(el) => { nodeRefs.current[s] = el; }} role="tab" aria-selected={on} tabIndex={on ? 0 : -1} onClick={() => go(s)}
                  className={`min-w-[78%] snap-center rounded-xl border-2 border-ink px-5 py-4 text-left md:min-w-0 md:flex-1 ${on ? "bg-violet text-white" : "bg-white"}`}>
                  <span className="flex items-center justify-between gap-2"><b className="text-lg">{s}단계 {STAGES[s].name}</b><span className="font-mono text-xs">카드 {cardsOfStage(s).length}</span></span>
                  <span className="mt-1 block font-mono text-xs">{rel === "current" ? "● 지금 여기" : RELATION_LABEL[rel] || " "}</span>
                </button>
              );
            })}
          </div>
          <button type="button" aria-label="다음 단계" disabled={stage === 3} onClick={() => go((stage + 1) as Stage)} className="btn-ghost !min-h-[48px] !px-4 disabled:opacity-30">▶</button>
        </div>
      </section>

      <section aria-labelledby="panel" className="mt-6" role="tabpanel">
        <h2 id="panel" className="text-2xl">{stage}단계 · {STAGES[stage].name}</h2>
        <p className="mt-2 leading-7">{STAGES[stage].mission} {STAGES[stage].challenge}</p>
        <p className="mt-1 text-sm text-mute">AI 특화 과제: {STAGES[stage].ai}</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {grid.map((c) => {
            const mine = isCurrent && (counts?.[c.id] ?? 0) > 0 && (c.id === primary || c.id === secondary); // 🟡 배지 범위 임시: 1·2순위만
            return (
              <li key={c.id}>
                <Link href={`/card/${c.id}?from=${stage}`} className="flex h-full min-h-[150px] flex-col gap-2 rounded-xl border border-line bg-white p-5 hover:border-ink">
                  <span className="flex flex-wrap gap-2">
                    {mine && <span className="chip bg-violet text-white">내 고민{c.id === primary ? " · 1순위" : " · 2순위"}</span>}
                    {current && <span className="chip bg-sand">{RELATION_LABEL[relationOf(current, c.stage)]}</span>}
                  </span>
                  <b className="text-lg leading-7">{c.title}</b><span className="text-[15px] leading-6 text-mute">{c.oneLiner}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      <CaseRoadmap />
    </main>
  );
}
