import { NextResponse } from "next/server";
import { casesOfCard, getCard } from "@/lib/data";
import { numbersAllowed } from "@/lib/numbers";
import { clientIp, limited } from "@/lib/ratelimit";

export const runtime = "nodejs";
const BANDS = ["5~9", "10~19", "20~34", "35~50", "51~100"];
const SPENDS = ["낮음", "중간", "높음", "모름"];
const MODELS = ["기업", "개인", "둘 다"];
const TECH = ["없음", "외주", "1~2명", "3명 이상"];
const RELS = ["past", "current", "upcoming", "unknown"];
const REL_TEXT: Record<string, string> = { past: "이미 지나온 단계의 병목(돌아보는 관점)", current: "지금 단계의 병목", upcoming: "앞으로 들어설 단계의 병목('이 단계에 들어서면' 관점)", unknown: "단계를 모르는 일반 관점" };
const cache = new Map<string, unknown>();

export async function POST(req: Request) {
  if (limited(clientIp(req))) return NextResponse.json({ source: "fallback", reason: "rate" }, { status: 429 });
  let body: Record<string, string>;
  try { body = await req.json(); } catch { return NextResponse.json({ source: "fallback", reason: "bad" }, { status: 400 }); }
  const card = getCard(String(body.cardId));
  if (!card || !BANDS.includes(body.band) || !SPENDS.includes(body.spend) || !MODELS.includes(body.customer) || !TECH.includes(body.tech) || !RELS.includes(body.relation)) {
    return NextResponse.json({ source: "fallback", reason: "bad" }, { status: 400 });
  }
  const ids = String(body.caseIds ?? "").split(",").filter(Boolean).slice(0, 3);
  const key = [card.id, body.relation, body.band, body.spend, body.customer, body.tech, ids.join("+")].join("|");
  if (cache.has(key)) return NextResponse.json(cache.get(key));
  // OpenRouter 키가 있으면 OpenRouter, 없으면 Anthropic 키를 사용합니다.
  const orKey = process.env.OPENROUTER_API_KEY;
  const apiKey = orKey ?? process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ source: "fallback", reason: "no-key" });
  const model = process.env.LLM_MODEL || (orKey ? "" : "claude-haiku-5-5");
  if (!model) return NextResponse.json({ source: "fallback", reason: "no-model" }); // OpenRouter는 모델 ID를 직접 지정해야 합니다

  const cs = casesOfCard(card.id).filter((c) => ids.includes(c.id)); // 화면에 보이는 상위 3건만 LLM에 전달
  if (cs.length === 0) return NextResponse.json({ source: "fallback", reason: "no-cases" });
  const sourceText = JSON.stringify({ card, cs }) + ` ${body.band}`;
  const prompt = `당신은 스타트업 IT 점검 서비스의 문장 작성자입니다. 아래 자료만 사용해 JSON으로 답하세요.
규칙: 제공된 사례에 없는 수치·사실은 쓰지 말 것. 핵심 리스크와 경고는 쓰지 말 것. 존댓말, 쉬운 말.
사용자: 인원 ${body.band}명, 월 지출 수준 ${body.spend}, 고객 ${body.customer}, 기술 인력 ${body.tech}. 관점: ${REL_TEXT[body.relation]}.
카드: ${JSON.stringify({ title: card.title, symptom: card.symptom, actions: card.actions })}
사례: ${JSON.stringify(cs.map((c) => ({ id: c.id, before: c.before, symptom: c.symptom, solution: c.solution, result: c.result, metric: c.big })))}
출력 형식: {"summaries":{"<사례id>":"사용자 조건에 맞춰 풀어 쓴 2문장 이내 요약"},"actions":["우리 회사에 적용하면 할 일 2~3개"]}`;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 9000);
    const r = orKey
      ? await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST", signal: ctrl.signal,
          headers: { Authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
          body: JSON.stringify({ model, max_tokens: 700, messages: [{ role: "user", content: prompt }] }),
        })
      : await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST", signal: ctrl.signal,
          headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
          body: JSON.stringify({ model, max_tokens: 700, messages: [{ role: "user", content: prompt }] }),
        });
    clearTimeout(timer);
    if (!r.ok) throw new Error(`llm ${r.status}`);
    const j = await r.json();
    const text: string = (orKey ? j.choices?.[0]?.message?.content : j.content?.[0]?.text) ?? "";
    const parsed = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    const summaries: Record<string, string> = {};
    for (const c of cs) {
      const s = parsed.summaries?.[c.id];
      if (typeof s === "string" && s.length < 400 && numbersAllowed(s, sourceText)) summaries[c.id] = s; // 불일치 시 사전 작성 문구 유지
    }
    const actions: string[] = Array.isArray(parsed.actions)
      ? parsed.actions.filter((a: unknown): a is string => typeof a === "string" && a.length < 200 && numbersAllowed(a, sourceText)).slice(0, 3) : [];
    const out = { source: "ai", summaries, actions: actions.length >= 2 ? actions : [] };
    cache.set(key, out);
    return NextResponse.json(out);
  } catch {
    return NextResponse.json({ source: "fallback", reason: "llm" });
  }
}
