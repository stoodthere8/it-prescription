// LLM 출력의 숫자가 원자료에 있는지 대조한다 (기획서 7.3)
export const extractNumbers = (text: string): string[] => (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(/,/g, ""));
export function numbersAllowed(output: string, sourceText: string): boolean {
  const allowed = new Set(extractNumbers(sourceText));
  return extractNumbers(output).every((n) => allowed.has(n));
}
