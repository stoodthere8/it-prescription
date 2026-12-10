"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { cards, cases, getCard, signals } from "@/lib/data";
import { rankBottlenecks, rankCases, sizeLabel, tally, tieBreak } from "@/lib/engine";
import { loadAnswers } from "@/lib/session";
import { STAGES } from "@/lib/stages";
import type { Answers, Case, Stage } from "@/lib/types";

const ST: Stage[] = [1, 2, 3];
const TINTS = ["#EFE7F4", "#E2EEF8", "#FBEFD6", "#E3F2E3", "#F9E3E3", "#E9E9F7"]; // 같은 병목 패턴은 같은 배경색 (패턴 순서대로 돌려 씀)
const tintOf = (cardId: string | null) => (cardId ? TINTS[Math.max(0, cards.findIndex((c) => c.id === cardId)) % TINTS.length] : "#ECECE8");
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

/** 단계 타이틀 → 굵은 바 위 노드 → 패턴별 세로 띠로 묶은 사례 카드. 진단 결과에 해당하는 패턴은 위로 올려 보라색으로 강조 */
export default function CaseRoadmap() {
  const [answers, setAnswers] = useState<Answers | null>(null);
  useEffect(() => setAnswers(loadAnswers()), []);

  const { hit, current, secPattern } = useMemo(() => {
    if (!answers) return { hit: new Set<string>(), current: null as Stage | null, secPattern: null as string | null };
    const { primary, secondary } = rankBottlenecks(tally(answers.signals, signals), cards);
    return { hit: new Set([primary, secondary].filter(Boolean) as string[]), current: answers.stage, secPattern: secondary ? cards.find((k) => k.id === secondary)?.pattern ?? null : null };
  }, [answers]);

  const columns = ST.map((s) => {
    const list = cases.filter((c) => c.stage === s);
    const groups: { id: string | null; items: Case[]; total: number }[] = [];
    for (const c of list) { const g = groups.find((x) => x.id === c.cardId); if (g) g.items.push(c); else groups.push({ id: c.cardId, items: [c], total: 0 }); }
    groups.sort((a, b) => Number(hit.has(b.id ?? "")) - Number(hit.has(a.id ?? "")));
    // 병목마다 대표 3건만 보여 준다. 진단 후에는 유사도 순, 전에는 최신·수치 있는 순
    groups.forEach((g) => {
      g.total = g.items.length;
      g.items = (answers ? rankCases({ headcount: answers.headcount, customer: answers.customer, secondaryPattern: secPattern }, g.items).map((r) => r.case) : [...g.items].sort(tieBreak)).slice(0, 3);
    });
    return { s, count: list.length, groups };
  });

  return (
    <section aria-labelledby="roadmap" className="mt-16">
      <h2 id="roadmap" className="text-3xl md:text-4xl">단계별 사례 {cases.length}건 한눈에 보기</h2>
      <p className="mt-3 max-w-2xl leading-7 text-mute">
        {answers ? "라임색이 내가 고른 단계예요. 내 답변에 해당한 병목은 각 단계 맨 위에 “내 고민” 표시와 함께 올려 두었습니다." : "진단을 마치면 내 답변에 해당하는 병목이 각 단계 맨 위로 올라옵니다."} 같은 색 묶음은 같은 병목 패턴이고, 병목마다 대표 사례 3건만 보여 드려요.
      </p>

      <div className="relative mt-10 grid gap-10 md:grid-cols-3 md:gap-6">
        <div aria-hidden className="absolute bottom-0 left-[11px] top-0 w-2 rounded-full bg-ink md:hidden" />
        {columns.map(({ s, count, groups }, i) => {
          const here = current === s;
          const dot = `h-8 w-8 rounded-full border-[5px] border-ink ${here ? "bg-lime" : "bg-white"}`;
          return (
            <div key={s} className="relative pl-12 md:pl-0">
              <span aria-hidden className={`absolute left-0 top-3 md:hidden ${dot}`} />
              <div className={`rounded-xl p-4 text-ink md:text-center ${here ? "bg-lime" : "bg-sand"}`}>
                <b className="text-lg">{s}단계 {STAGES[s].name}</b>
                <p className="font-mono text-xs">사례 {count}개</p>
              </div>
              <div aria-hidden className="relative mt-4 hidden h-8 md:block">
                <div className={`absolute top-3 h-2 bg-ink ${i === 0 ? "left-1/2 -right-3 rounded-l-full" : i === 2 ? "-left-3 right-1/2 rounded-r-full" : "-inset-x-3"}`} />
                <span className={`absolute left-1/2 top-0 -translate-x-1/2 ${dot}`} />
              </div>
              <div className="mt-4 flex flex-col gap-6">
                {count === 0 && <p className="rounded-xl bg-sand p-4 text-sm text-mute">아직 준비 중인 사례입니다.</p>}
                {groups.map((g) => {
                  const on = !!g.id && hit.has(g.id);
                  const card = g.id ? getCard(g.id) : null;
                  return (
                    <div key={g.id ?? "none"} className="rounded-2xl p-3" style={{ background: tintOf(g.id) }}>
                      <div className="px-1 pb-3 pt-1">
                        <p className="font-mono text-[11px] font-medium text-mute">병목 패턴{on ? " · 내 고민" : ""}</p>
                        <h3 className="text-[22px] leading-[30px]">{card?.title ?? "병목 패턴 미정"}</h3>
                        <p className="mt-1.5 text-[12.5px] leading-[19px] text-mute">{card?.symptom ?? g.items[0].symptom}</p>
                      </div>
                      <ul className="flex flex-col gap-3">{g.items.map((c) => <CaseItem key={c.id} c={c} />)}</ul>
                      {g.id && g.total > 3 && <Link href={`/card/${g.id}`} className="mt-3 inline-block px-1 font-mono text-sm font-bold underline">이 병목의 사례 {g.total}건 보러 가기 →</Link>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function CaseItem({ c }: { c: Case }) {
  const pills = [sizeLabel(c), c.segment !== "미확인" ? c.segment : null, c.industry, c.model !== "미확인" ? c.model : null].filter(Boolean) as string[];
  const rest = c.result && c.result !== c.big ? c.result : "";
  const fromSrc = (u: string) => host(u);
  const src = fromSrc(c.sourceUrl);
  return (
    <li className="overflow-hidden rounded-xl bg-white">
      <div className="flex flex-col gap-2.5 p-4">
        <span className="self-start rounded-md bg-ink px-3 py-1 text-lg font-black leading-6 tracking-tight text-white">{c.name}</span>
        <div className="flex flex-wrap gap-1.5">{pills.map((p) => <span key={p} className="rounded-full bg-sand px-2.5 text-xs leading-[18px] text-mute">{p}</span>)}</div>
        {c.solution && <p className="text-base font-bold leading-6">{c.solution}</p>}
        <div className="flex gap-1.5">
          <div className="flex-1 rounded-lg bg-sand p-2.5"><p className="font-mono text-xs font-medium text-mute">이전</p><p className="mt-1 text-[13px] leading-5">{c.symptom || "원문에 없음"}</p></div>
          <span aria-hidden className="self-center text-xl font-black">→</span>
          <div className="flex-1 rounded-lg bg-limetint p-2.5"><p className="font-mono text-xs font-medium text-mute">이후</p><p className="mt-1 text-sm font-black leading-5">{c.big || "원문에 없음"}</p>{rest && <p className="mt-1 text-[13px] leading-5">{rest}</p>}</div>
        </div>
        <div className="flex items-center gap-4 pt-1">
          <a href={c.sourceUrl || undefined} className="font-mono text-xs text-mute underline">출처 {src}{c.year ? ` · ${c.year}` : ""}</a>
          {c.flag && <b className="ml-auto text-lg font-black leading-none text-warn" title="확인 필요 (내부 표시)" aria-label="확인 필요">!</b>}
        </div>
      </div>
    </li>
  );
}
