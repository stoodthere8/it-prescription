export type Stage = 1 | 2 | 3;
export type Role = "C레벨" | "현업 실무자" | "IT 담당자";
export type Mode = "현상형" | "기술형";
export type Spend = "낮음" | "중간" | "높음" | "모름";
export type Customer = "기업" | "개인" | "둘 다";
export type Tech = "없음" | "외주" | "1~2명" | "3명 이상";
export type Band = "5~9" | "10~19" | "20~34" | "35~50" | "51~100";
export type Relation = "past" | "current" | "upcoming" | "unknown";

export interface Card {
  id: string; stage: Stage; pattern: string; order: number;
  title: string; oneLiner: string; symptom: string; risk: string;
  donts: string[]; actions: string[]; caseIds: string[];
}
export interface Signal { id: string; mode: Mode; role: Role; text: string; cardId: string }
export type CaseModel = "B2B" | "B2C" | "혼합" | "미확인";
export interface Case {
  id: string; cardId: string | null; stage: Stage;
  name: string; nameKind: "한국" | "외국" | "익명";
  industry: string; segment: string; model: CaseModel;
  sizeText: string; sizeMin: number | null; sizeMax: number | null; // 사례 기업의 현재 규모 추정(웹 검증 전). null = 미확인
  large: boolean; // Segment가 대기업이거나 251명 초과 → 항상 '참고용'
  secondaryPattern: string | null; // 근접 2순위 패턴 (예: "P6")
  symptom: string; before: string; solution: string;
  big: string; result: string; // big = 카드에 크게 보일 핵심 수치
  sourceUrl: string; year: number | null; grade: string;
  flag?: boolean; // 내부 확인용 표시 ("!")
}
export interface Answers {
  role: Role; headcount: Band; stage: Stage; spend: Spend; customer: Customer;
  signals: string[]; tech: Tech;
}
export interface Tailored { summaries: Record<string, string>; actions: string[] }
