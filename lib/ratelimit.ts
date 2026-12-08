// 단순 메모리 기반 IP 제한. 서버리스에서는 인스턴스별로 따로 동작하므로, 운영에서는 외부 저장소(Upstash 등)로 교체를 권장한다.
const hits = new Map<string, number[]>();
export function limited(ip: string, max = Number(process.env.RATE_LIMIT_PER_10MIN ?? 20), windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > max;
}
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
