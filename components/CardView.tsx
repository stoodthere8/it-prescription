"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { RELATION_LABEL, rankBottlenecks, rankCases, relationOf, sizeLabel, tally, tieBreak } from "@/lib/engine";
import { cards, signals } from "@/lib/data";
import { loadAnswers } from "@/lib/session";
import type { Answers, Card, Case, Tailored } from "@/lib/types";

type TState = "idle" | "loading" | "ai" | "fallback";

export default function CardView({ card, cases, prev, next }: { card: Card; cases: Case[]; prev: Card | null; next: Card | null }) {
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [tailored, setTailored] = useState<Tailored | null>(null);
  const [state, setState] = useState<TState>("idle");

  useEffect(() => { setAnswers(loadAnswers()); }, []);
  const rel = relationOf(answers?.stage ?? null, card.stage);
  const { primary, secondary } = useMemo(() => (answers ? rankBottlenecks(tally(answers.signals, signals), cards) : { primary: null, secondary: null }), [answers]);
  // 카드 상세에는 유사도 상위 3건만 보여 준다 (기획서 7.1 ③)
  const ranked = useMemo(() => {
    const secPattern = secondary ? cards.find((k) => k.id === secondary)?.pattern ?? null : null;
    const all = answers ? rankCases({ headcount: answers.headcount, customer: answers.customer, secondaryPattern: secPattern }, cases) : [...cases].sort(tieBreak).map((c) => ({ case: c, sim: null }));
    return all.slice(0, 3);
  }, [answers, cases, secondary]);
  const shownIds = ranked.map((r) => r.case.id).join(",");

  useEffect(() => {
    if (!answers) return;
    let alive = true;
    setState("loading");
    fetch("/api/tailor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ cardId: card.id, relation: rel, band: answers.headcount, spend: answers.spend, customer: answers.customer, tech: answers.tech, caseIds: shownIds }) })
      .then((r) => r.json())
      .then((j) => { if (!alive) return; if (j.source === "ai") { setTailored({ summaries: j.summaries ?? {}, actions: j.actions ?? [] }); setState("ai"); } else setState("fallback"); })
      .catch(() => alive && setState("fallback"));
    return () => { alive = false; };
  }, [answers, card.id, rel, shownIds]);

  const actionsTitle = rel === "upcoming" ? "이 단계에 들어서면" : rel === "past" ? "돌아보며 점검할 것" : "우리 회사에 적용하면";
  const useAi = state === "ai" && tailored && tailored.actions.length >= 2;

  return (
    <main className="mx-auto max-w-[1100px] px-5 py-8 md:px-16 md:py-10">
      <Link href={`/hub?stage=${card.stage}`} className="inline-flex min-h-[44px] items-center font-bold underline">← {card.stage}단계 전체 보기</Link>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="chip bg-limetint">{card.stage}단계</span>
        {rel !== "unknown" && <span className="chip bg-sand">{RELATION_LABEL[rel]}</span>}
        {primary === card.id && <span className="chip bg-violet text-white">내 고민 · 1순위</span>}
      </div>
      <h1 className="mt-3 text-3xl leading-tight md:text-4xl">{card.title}</h1>
      {!answers && <p className="mt-3 rounded-xl bg-limetint p-4">일반 안내로 보고 계세요. <Link href="/survey" className="font-bold underline">설문으로 내 상황에 맞춰 보기</Link></p>}

      <section className="mt-6 grid gap-4 md:grid-cols-2" aria-label="증상과 리스크">
        <div className="rounded-xl border border-line bg-white p-5"><h2 className="text-lg">이런 모습으로 나타나요</h2><p className="mt-2 leading-7">{card.symptom}</p></div>
        <div className="rounded-xl border border-line bg-white p-5"><h2 className="text-lg">방치하면 3~6개월 안에</h2><p className="mt-2 leading-7">{card.risk}</p></div>
      </section>

      <section className="mt-8" aria-label="비슷한 사례">
        <h2 className="text-2xl">비슷한 회사는 이렇게 풀었어요</h2>
        {cases.length > 3 && <p className="mt-1 text-sm text-mute">사례 {cases.length}건 중 우리 회사와 가까운 3건만 보여 드려요.</p>}
        {cases.length === 0 && <p className="mt-2 rounded-xl bg-sand p-4 text-[15px] leading-7">이 병목의 사례는 아직 준비 중입니다.</p>}
        <ul className="mt-4 flex flex-col gap-4">
          {ranked.map(({ case: c, sim }) => (
            <li key={c.id} className="rounded-xl border-2 border-ink bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-sm"><b>{c.name}</b>{[sizeLabel(c), c.model !== "미확인" ? c.model : null, c.industry].filter(Boolean).map((t) => ` · ${t}`).join("")}</p>
                <span className="flex flex-wrap gap-2">
                  {sim && <span className="chip bg-sand">유사도 {sim.score}점</span>}
                  {sim?.referenceOnly && <span className="chip bg-limetint">참고용</span>}
                  {state === "ai" && tailored?.summaries[c.id] && <span className="chip bg-limetint">AI가 맞춤 작성</span>}
                </span>
              </div>
              {state === "loading" ? <div className="mt-3 flex flex-col gap-2" aria-live="polite"><div className="skeleton h-4 w-3/4" /><div className="skeleton h-4 w-1/2" /><span className="sr-only">맞춤 문장을 쓰는 중</span></div>
                : tailored?.summaries[c.id] && state === "ai" ? <p className="mt-3 text-[17px] leading-8">{tailored.summaries[c.id]}</p> : null}
              <dl className="mt-3 grid gap-2 text-[15px] leading-7 md:grid-cols-3">
                <div><dt className="font-mono text-xs text-mute">기존 방식</dt><dd>{c.before || c.symptom || "원문에 없음"}</dd></div>
                <div><dt className="font-mono text-xs text-mute">바꾼 방법</dt><dd>{c.solution || "원문에 없음"}</dd></div>
                <div><dt className="font-mono text-xs text-mute">결과와 대가</dt><dd>{c.result || c.big || "원문에 없음"}</dd></div>
              </dl>
              {sim?.referenceOnly && <p className="mt-3 text-sm text-warn">가장 가까운 사례일 뿐, 조건이 다를 수 있습니다.</p>}
              <p className="mt-2 font-mono text-xs text-mute">{c.sourceUrl ? <a className="underline" href={c.sourceUrl}>원문 보기{c.year ? ` (${c.year})` : ""}</a> : "출처 없음"}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-warn">주의: 이 사례는 우리 회사와 인원·지출·사업 모델이 다를 수 있습니다. 그대로 따르기 전에 담당자와 확인하세요.</p>
      </section>

      <section className="mt-8 rounded-xl border border-line bg-white p-5" aria-label="하지 말아야 할 것">
        <h2 className="text-lg">하지 말아야 할 것</h2>
        <ul className="mt-2 list-disc pl-5 leading-7">{card.donts.map((d) => <li key={d}>{d}</li>)}</ul>
      </section>

      <section className="mt-6 rounded-xl border border-line bg-white p-5" aria-label={actionsTitle} aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg">{answers ? actionsTitle : "먼저 해 볼 것 (일반)"}</h2>
          {useAi ? <span className="chip bg-limetint">AI가 맞춤 작성</span> : state === "fallback" ? <span className="chip bg-sand">사람이 쓴 기본 문장</span> : null}
        </div>
        {state === "loading" ? <div className="mt-3 flex flex-col gap-2"><div className="skeleton h-4 w-2/3" /><div className="skeleton h-4 w-1/2" /><div className="skeleton h-4 w-3/5" /></div> : (
          <ol className="mt-3 flex flex-col gap-3">
            {(useAi ? tailored!.actions : card.actions).map((a, i) => (
              <li key={a} className="flex items-start gap-3"><span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-ink font-bold text-lime">{i + 1}</span><span className="pt-0.5 text-[17px] leading-7">{a}</span></li>
            ))}
          </ol>
        )}
        {state === "fallback" && <p className="mt-3 text-sm text-mute">맞춤 문장을 만드는 데 시간이 걸려 기본 문장으로 보여 드려요. 결과와 사례 숫자는 그대로입니다.</p>}
      </section>

      <Cta card={card} answers={answers} primary={primary} />

      <nav className="mt-8 flex flex-wrap items-center justify-between gap-3" aria-label="카드 이동">
        {prev ? <Link className="btn-ghost" href={`/card/${prev.id}`}>← {prev.title}</Link> : <span />}
        <Link className="btn-ghost" href={`/hub?stage=${card.stage}`}>단계 전체 보기</Link>
        {next ? <Link className="btn-ghost" href={`/card/${next.id}`}>{next.title} →</Link> : <span />}
      </nav>
    </main>
  );
}

function Cta({ card, answers, primary }: { card: Card; answers: Answers | null; primary: string | null }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [stored, setStored] = useState(true);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) { setMsg("필수 동의에 체크해 주세요."); return; }
    setStatus("sending"); setMsg("");
    try {
      const r = await fetch("/api/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, consent, marketing, website, cardId: card.id, stage: answers?.stage ?? card.stage, primary, role: answers?.role ?? null }) });
      const j = await r.json();
      if (j.ok) { setStored(j.stored !== false); setStatus("done"); } else { setStatus("error"); setMsg(j.error === "email" ? "이메일 형식을 확인해 주세요." : j.error === "rate" ? "잠시 후 다시 시도해 주세요." : "저장 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요."); }
    } catch { setStatus("error"); setMsg("네트워크 문제가 생겼어요. 잠시 후 다시 시도해 주세요."); }
  };

  return (
    <section className="mt-6 rounded-xl border-2 border-ink bg-white p-5" aria-label="이메일로 받기" aria-live="polite">
      {status === "done" ? (
        <div><h2 className="text-xl">{stored ? "접수했어요" : "확인했어요"}</h2><p className="mt-2 leading-7">{stored ? `‘${card.title}’ 실행 체크리스트를 준비되는 대로 보내 드릴게요.` : "지금은 테스트 기간이라 이메일을 저장하지 않았어요. 정식으로 열면 다시 안내드릴게요."}</p></div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
          <h2 className="text-xl">이 병목의 실행 체크리스트 받기</h2>
          <label className="text-sm" htmlFor="email">이메일</label>
          <input id="email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" className="min-h-[56px] rounded-xl border-2 border-ink px-4 text-base" />
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" />
          <label className="flex min-h-[44px] items-start gap-3 text-[15px] leading-6"><input type="checkbox" className="mt-1 h-6 w-6 accent-ink" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>[필수] 체크리스트 발송을 위해 이메일 주소를 수집·이용하는 것에 동의합니다. 함께 저장되는 정보: 동의 시각, 판정 단계, 1순위 병목, 카드, 역할. 보관 기간: [확정 필요]. <Link href="/privacy" className="underline">자세히 보기</Link></span></label>
          <label className="flex min-h-[44px] items-start gap-3 text-[15px] leading-6"><input type="checkbox" className="mt-1 h-6 w-6 accent-ink" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} /><span>[선택] 서비스 소식과 제안 등 광고성 정보 수신에 별도로 동의합니다. 동의하지 않아도 체크리스트를 받을 수 있습니다.</span></label>
          {msg && <p role="alert" className="text-warn">{msg}</p>}
          <div><button className="btn" disabled={status === "sending"}>{status === "sending" ? "보내는 중…" : "받아보기"}</button></div>
        </form>
      )}
    </section>
  );
}
