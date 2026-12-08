import { describe, expect, it } from "vitest";
import { cards, cases, signals } from "@/lib/data";
import { rankBottlenecks, rankCases, similarity, sortCards, tally, validateSignals, signalsFor } from "@/lib/engine";
import { numbersAllowed } from "@/lib/numbers";
import type { Answers } from "@/lib/types";

const pick = (cardId: string, role: string, n: number) => signals.filter((s) => s.cardId === cardId && s.role === role).slice(0, n).map((s) => s.id);

describe("데이터 검증", () => {
  it("모든 시그널이 카드 1장에 대응하고 개수 규칙을 지킨다", () => expect(validateSignals(signals, cards)).toEqual([]));
  it("화면에 나오는 선택지 수: 1단계 9, 2단계 15, 3단계 12", () => {
    expect([1, 2, 3].map((st) => signalsFor("C레벨", st as 1 | 2 | 3, signals, cards).length)).toEqual([9, 15, 12]);
    expect([1, 2, 3].map((st) => signalsFor("현업 실무자", st as 1 | 2 | 3, signals, cards).length)).toEqual([9, 15, 12]);
  });
  it("사례의 cardId는 실제 카드이거나 미정(null)이다", () => cases.forEach((c) => expect(c.cardId === null || cards.some((k) => k.id === c.cardId)).toBe(true)));
  it("카드의 caseIds가 사례와 일치한다", () => cards.forEach((k) => expect(k.caseIds.sort()).toEqual(cases.filter((x) => x.cardId === k.id).map((x) => x.id).sort())));
});

// 가상 회사 10개: [선택한 시그널, 기대 1순위, 기대 2순위]
const companies: [string[], string | null, string | null][] = [
  [[...pick("s2-p3", "C레벨", 3), ...pick("s2-p9", "C레벨", 1)], "s2-p3", "s2-p9"],
  [[...pick("s2-p2", "현업 실무자", 2), ...pick("s2-p8", "현업 실무자", 1)], "s2-p2", "s2-p8"],
  [[...pick("s1-p4", "C레벨", 2), ...pick("s1-p5", "C레벨", 1), ...pick("s1-p6", "C레벨", 1)], "s1-p4", "s1-p5"],
  [[...pick("s3-p1", "C레벨", 3)], "s3-p1", null],
  [[...pick("s3-p7", "C레벨", 2), ...pick("s3-p10", "C레벨", 2)], "s3-p7", "s3-p10"], // 동점: 카드 순서 우선(임시 규칙)
  [[], null, null],
  [[...pick("s2-p6", "IT 담당자", 1), ...pick("s2-p9", "IT 담당자", 1)], "s2-p6", "s2-p9"],
  [[...pick("s3-p8", "현업 실무자", 3), ...pick("s3-p1", "현업 실무자", 1)], "s3-p8", "s3-p1"],
  [[...pick("s1-p6", "현업 실무자", 3)], "s1-p6", null],
  [[...pick("s2-p8", "C레벨", 3), ...pick("s2-p2", "C레벨", 3), ...pick("s2-p3", "C레벨", 1)], "s2-p2", "s2-p8"], // 동점 → 카드 순서
];
describe("1·2차 병목", () => {
  companies.forEach(([sel, p, s], i) => it(`가상 회사 ${i + 1}`, () => expect(rankBottlenecks(tally(sel, signals), cards)).toEqual({ primary: p, secondary: s })));
});

describe("정렬과 유사도", () => {
  it("현재 단계는 선택 수가 많은 카드가 앞, 다른 단계는 고정 순서", () => {
    const counts = tally(pick("s2-p9", "C레벨", 3), signals);
    const stage2 = cards.filter((c) => c.stage === 2);
    expect(sortCards(stage2, counts, true)[0].id).toBe("s2-p9");
    expect(sortCards(stage2, counts, false).map((c) => c.id)).toEqual(stage2.map((c) => c.id));
  });
  const user = { headcount: "10~19" as const, customer: "기업" as const, secondaryPattern: "P6" };
  const mk = (over: Partial<typeof cases[0]> = {}): typeof cases[0] => ({
    id: "t", cardId: "s2-p3", stage: 2, name: "T", nameKind: "외국", industry: "SaaS", segment: "스타트업", model: "B2B",
    sizeText: "약 15명", sizeMin: 15, sizeMax: 15, large: false, secondaryPattern: "P6", symptom: "", before: "", solution: "", big: "", result: "",
    sourceUrl: "", year: 2025, grade: "A", ...over });
  it("규모 같음·모델 일치·2차 병목 일치면 100점", () => { const s = similarity(user, mk()); expect(s.score).toBe(100); expect(s.referenceOnly).toBe(false); });
  it("규모 점수표: 인접 0.6, 두 구간 0.3, 세 구간 이상 0", () => {
    const f = (min: number) => similarity(user, mk({ sizeMin: min, sizeMax: min, secondaryPattern: null })).score;
    expect(f(25)).toBe(Math.round(((60 * 0.6 + 25) / 100) * 100)); // 20~34 = 인접
    expect(f(40)).toBe(Math.round(((60 * 0.3 + 25) / 100) * 100)); // 35~50 = 두 구간
    expect(f(150)).toBe(25); // 101~250 = 세 구간
  });
  it("범위가 사용자 구간을 포함하면 0.8", () => expect(similarity(user, mk({ sizeMin: 1, sizeMax: 49, secondaryPattern: null })).score).toBe(Math.round(((60 * 0.8 + 25) / 100) * 100)));
  it("251명 초과·대기업은 규모 0, 대기업은 항상 참고용", () => {
    expect(similarity(user, mk({ sizeMin: 5000, sizeMax: 5000 })).score).toBe(40);
    expect(similarity(user, mk({ large: true })).referenceOnly).toBe(true);
  });
  it("사례 규모 미확인은 0.4, 표시가 켜진다", () => { const s = similarity(user, mk({ sizeMin: null, sizeMax: null, secondaryPattern: null })); expect(s.score).toBe(Math.round(((60 * 0.4 + 25) / 100) * 100)); expect(s.sizeUnknown).toBe(true); });
  it("사업 모델: 일치 1, 한쪽이 둘 다/혼합이면 0.5, 불일치 0, 미확인 0.5", () => {
    const g = (customer: "기업" | "개인" | "둘 다", model: typeof cases[0]["model"]) => similarity({ ...user, customer }, mk({ model })).score;
    expect(g("기업", "혼합")).toBe(Math.round((60 + 12.5 + 15) / 100 * 100));
    expect(g("둘 다", "B2B")).toBe(Math.round((60 + 12.5 + 15) / 100 * 100));
    expect(g("개인", "B2B")).toBe(75);
    expect(g("기업", "미확인")).toBe(Math.round((60 + 12.5 + 15) / 100 * 100));
  });
  it("2차 병목이 없으면 15점을 빼고 85점 만점으로 환산", () => expect(similarity({ ...user, secondaryPattern: null }, mk()).score).toBe(100));
  it("60 미만이면 참고용", () => expect(similarity({ headcount: "5~9", customer: "개인" }, mk({ sizeMin: 300, sizeMax: 300 })).referenceOnly).toBe(true));
  it("가까운 사례가 앞에 오고, 동점이면 최신 연도가 앞", () => {
    const r = rankCases(user, [mk({ id: "far", sizeMin: 150, sizeMax: 150 }), mk({ id: "old", year: 2020 }), mk({ id: "new", year: 2026 })]);
    expect(r.map((x) => x.case.id)).toEqual(["new", "old", "far"]);
  });
});

describe("숫자 대조", () => {
  it("원자료에 있는 숫자만 허용", () => { expect(numbersAllowed("5개월에서 6주로", "5개월 6주")).toBe(true); expect(numbersAllowed("40% 줄었다", "5개월 6주")).toBe(false); });
});
