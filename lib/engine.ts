// UI와 분리된 순수 함수. 기획서 7.1 참고.
import type { Answers, Band, Card, Case, Relation, Signal, Stage } from "./types";

export const REFERENCE_THRESHOLD = 60; // 설정값. 60 미만이면 '참고용'
export const WEIGHTS = { size: 60, model: 25, secondary: 15 } as const; // 기획서 v5 7.1. 월 지출은 점수에서 제외
const BAND_ORDER: Band[] = ["5~9", "10~19", "20~34", "35~50", "51~100"];
/** 사례 인원 구간 8단계 상한값. 5명 미만은 첫 구간으로 본다. */
const CASE_BUCKET_MAX = [9, 19, 34, 50, 100, 250, 1000, Infinity];
export const bucketOf = (n: number) => CASE_BUCKET_MAX.findIndex((m) => n <= m);

/** ① 선택한 시그널을 대응 카드별로 집계 */
export function tally(selectedIds: string[], signals: Signal[]): Record<string, number> {
  const byId = new Map(signals.map((s) => [s.id, s]));
  const counts: Record<string, number> = {};
  for (const id of new Set(selectedIds)) {
    const s = byId.get(id);
    if (s) counts[s.cardId] = (counts[s.cardId] ?? 0) + 1;
  }
  return counts;
}

/**
 * 1차·2차 병목. 선택 수 내림차순.
 * 🟡 동점 규칙은 미정 → 임시로 카드 고정 순서(order)가 앞선 쪽을 먼저 둔다.
 */
export function rankBottlenecks(counts: Record<string, number>, cards: Card[]) {
  const ranked = cards
    .filter((c) => (counts[c.id] ?? 0) > 0)
    .sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) || a.order - b.order);
  return { primary: ranked[0]?.id ?? null, secondary: ranked[1]?.id ?? null };
}

/** ② 카드 정렬. 현재 단계: 선택 수 많은 순 → 고정 순서. 다른 단계: 고정 순서 */
export function sortCards(stageCards: Card[], counts: Record<string, number> | null, isCurrent: boolean): Card[] {
  const fixed = [...stageCards].sort((a, b) => a.order - b.order);
  if (!isCurrent || !counts) return fixed;
  return fixed.sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) || a.order - b.order);
}

export interface Similarity { score: number; referenceOnly: boolean; sizeUnknown: boolean }
export interface SimUser { headcount: Band; customer: Answers["customer"]; secondaryPattern?: string | null }

/** 규모 근접(0~1). 값 표는 기획서 v5 7.1의 🟡 초기값 */
export function sizeScore(user: Band, c: Pick<Case, "sizeMin" | "sizeMax" | "large">): number {
  if (c.sizeMin == null || c.sizeMax == null) return 0.4;
  if (c.large || c.sizeMin > 250) return 0;
  const u = BAND_ORDER.indexOf(user);
  const lo = bucketOf(c.sizeMin), hi = bucketOf(c.sizeMax);
  if (lo === hi && c.sizeMin === c.sizeMax) { const d = Math.abs(lo - u); return d === 0 ? 1 : d === 1 ? 0.6 : d === 2 ? 0.3 : 0; }
  if (lo <= u && u <= hi) return lo === hi ? 1 : 0.8; // 범위가 사용자 구간을 포함
  const d = u < lo ? lo - u : u - hi;
  return d === 1 ? 0.6 : d === 2 ? 0.3 : 0;
}
export function modelScore(customer: Answers["customer"], model: Case["model"]): number {
  if (model === "미확인") return 0.5;
  const side = model === "B2B" ? "기업" : model === "B2C" ? "개인" : "둘 다";
  return customer === side ? 1 : customer === "둘 다" || side === "둘 다" ? 0.5 : 0;
}

/**
 * ③ 사례 유사도 100점 = 규모 근접 60 + 사업 모델 25 + 2차 병목 일치 15 (v5). 월 지출은 쓰지 않는다.
 * 사용자의 2차 병목이 없으면 15점 항목을 빼고 85점을 100점으로 환산한다(🟡 제안).
 * 60점 미만이거나 대규모 사례이면 '참고용'.
 */
export function similarity(user: SimUser, c: Case): Similarity {
  const hasSec = !!user.secondaryPattern;
  const raw = WEIGHTS.size * sizeScore(user.headcount, c) + WEIGHTS.model * modelScore(user.customer, c.model) + (hasSec && c.secondaryPattern === user.secondaryPattern ? WEIGHTS.secondary : 0);
  const max = WEIGHTS.size + WEIGHTS.model + (hasSec ? WEIGHTS.secondary : 0);
  const score = Math.round((raw / max) * 100);
  return { score, referenceOnly: score < REFERENCE_THRESHOLD || c.large, sizeUnknown: c.sizeMin == null };
}

/** 동점이면 최신 연도 → 수치가 있는 사례 순 (🟡 제안) */
export const tieBreak = (a: Case, b: Case) => (b.year ?? 0) - (a.year ?? 0) || Number(!!b.big) - Number(!!a.big);

export function rankCases(user: SimUser, list: Case[]) {
  return list
    .map((c) => ({ case: c, sim: similarity(user, c) }))
    .sort((a, b) => b.sim.score - a.sim.score || tieBreak(a.case, b.case));
}

/** 인원 표기: 현재 기준 추정치임을 드러낸다 */
export function sizeLabel(c: Case): string {
  if (c.sizeMin == null) return "인원 미확인";
  return `현재 기준 ${c.sizeText}(추정)`;
}

export function relationOf(current: Stage | null, cardStage: Stage): Relation {
  if (current == null) return "unknown";
  return cardStage < current ? "past" : cardStage > current ? "upcoming" : "current";
}
export const RELATION_LABEL: Record<Relation, string> = { past: "지나온 병목", current: "현재 위치", upcoming: "다가올 병목", unknown: "" };

/** 검증: 모든 시그널은 정확히 카드 1장에 대응, 카드별 선택지 수 규칙 */
export function validateSignals(signals: Signal[], cards: Card[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const cardIds = new Set(cards.map((c) => c.id));
  for (const s of signals) {
    if (ids.has(s.id)) errors.push(`중복 ID: ${s.id}`);
    ids.add(s.id);
    if (!cardIds.has(s.cardId)) errors.push(`${s.id}: 없는 카드 ${s.cardId}`);
  }
  for (const c of cards) {
    const n = (role: string) => signals.filter((s) => s.cardId === c.id && s.role === role).length;
    if (n("C레벨") !== 3) errors.push(`${c.id}: C레벨 선택지 ${n("C레벨")}개 (3개여야 함)`);
    if (n("현업 실무자") !== 3) errors.push(`${c.id}: 현업 선택지 ${n("현업 실무자")}개 (3개여야 함)`);
    const t = n("IT 담당자");
    if (t < 1 || t > 2) errors.push(`${c.id}: 기술형 선택지 ${t}개 (1~2개여야 함)`);
  }
  return errors;
}

/** 역할에 맞는 선택지 풀 + 선택한 단계의 카드만 */
export function signalsFor(role: Answers["role"], stage: Stage, signals: Signal[], cards: Card[]) {
  const stageCards = new Set(cards.filter((c) => c.stage === stage).map((c) => c.id));
  return signals.filter((s) => s.role === role && stageCards.has(s.cardId));
}
