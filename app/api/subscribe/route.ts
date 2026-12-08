import { NextResponse } from "next/server";
import { getCard } from "@/lib/data";
import { clientIp, limited } from "@/lib/ratelimit";

export const runtime = "nodejs";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  if (limited(clientIp(req), 5)) return NextResponse.json({ ok: false, error: "rate" }, { status: 429 });
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, error: "bad" }, { status: 400 }); }
  if (b.website) return NextResponse.json({ ok: true }); // 허니팟
  const email = String(b.email ?? "").trim();
  if (!EMAIL.test(email) || email.length > 200) return NextResponse.json({ ok: false, error: "email" }, { status: 400 });
  if (b.consent !== true) return NextResponse.json({ ok: false, error: "consent" }, { status: 400 });
  if (!getCard(String(b.cardId))) return NextResponse.json({ ok: false, error: "bad" }, { status: 400 });

  // 수집 항목은 최소화: 이메일, 동의 시각, 판정 단계, 1차 병목 코드, 카드 ID, 역할 코드 (+선택 광고 동의 여부)
  const row = {
    email, consentAt: new Date().toISOString(),
    stage: Number(b.stage) || null, primary: typeof b.primary === "string" ? b.primary.slice(0, 20) : null,
    cardId: String(b.cardId), role: typeof b.role === "string" ? b.role.slice(0, 20) : null,
    marketingConsent: b.marketing === true,
  };
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!url) {
    // ✅ 테스트 단계(v5 9.2): 저장소를 연결하지 않는다. 정상 응답하되 저장하지 않았음을 알린다. 런칭 전에 저장소를 정한다.
    return NextResponse.json({ ok: true, stored: false });
  }
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(row) });
    if (!r.ok) throw new Error(String(r.status));
    return NextResponse.json({ ok: true, stored: true });
  } catch {
    return NextResponse.json({ ok: false, error: "storage" }, { status: 502 });
  }
}
