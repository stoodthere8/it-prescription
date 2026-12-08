import type { Role, Stage } from "./types";
export const STAGES: Record<Stage, { name: string; mission: string; challenge: string; ai: string }> = {
  1: { name: "초기", mission: "제한된 자원으로 문제를 정의하고 MVP 가설을 검증합니다.", challenge: "완벽한 구조를 좇다 자원을 다 쓰는 일이 가장 큰 위험입니다.", ai: "양질의 데이터 확보, 모델·API 조합 결정, 기술 인력 부족" },
  2: { name: "안정화", mission: "제품-시장 적합성을 입증하고 반복 가능한 운영 구조를 만듭니다.", challenge: "급조한 코드, 임시 스크립트, 수작업의 한계와 기술 부채가 쌓입니다.", ai: "출력 일관성·안전성 평가 체계, 피드백 루프 정교화" },
  3: { name: "성장", mission: "트래픽과 조직이 커져도 지속 가능한 실행 체계를 만듭니다.", challenge: "흩어진 워크플로우와 비정형 운영이 속도를 늦춥니다.", ai: "추론 비용 증가에 따른 마진 방어, 보안·권한·규제 거버넌스" },
};
export const ROLE_INTRO: Record<Role, { q5: string; sub: string }> = {
  "C레벨": { q5: "최근 3개월, 회사에서 겪은 일을 모두 골라 주세요", sub: "경영진 입장에서 느끼는 상황이면 됩니다. 여러 개를 골라도 됩니다." },
  "현업 실무자": { q5: "일하면서 불편했던 일을 모두 골라 주세요", sub: "내 업무에서 자주 겪는 일이면 됩니다. 여러 개를 골라도 됩니다." },
  "IT 담당자": { q5: "운영 중인 시스템에서 확인되는 상황을 모두 골라 주세요", sub: "기술 용어로 묻습니다. 여러 개를 골라도 됩니다." },
};
export const ROLE_MODE = { "C레벨": "현상형", "현업 실무자": "현상형", "IT 담당자": "기술형" } as const;
export const BANDS = ["5~9", "10~19", "20~34", "35~50", "51~100"] as const; // 🟡 Q1 구간은 제안값
export const SPEND_OPTIONS = [
  { v: "낮음", label: "낮음", hint: "월 50만 원 미만 (예시 구간)" },
  { v: "중간", label: "중간", hint: "월 50만~300만 원 (예시 구간)" },
  { v: "높음", label: "높음", hint: "월 300만 원 이상 (예시 구간)" },
  { v: "모름", label: "잘 모르겠다", hint: "유사도 계산에서 이 항목을 빼고 계산합니다" },
] as const;
export const STAGE_OPTIONS = [
  { v: 1, label: "제품을 만들고 있고, 고객 반응을 확인하는 중이다" },
  { v: 2, label: "고객이 쓰고 있고, 운영을 안정시키는 중이다" },
  { v: 3, label: "고객과 매출이 빠르게 늘고 있다" },
] as const;
