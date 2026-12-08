import { Suspense } from "react";
import Hub from "@/components/Hub";
export const metadata = { title: "진단 결과 · IT 처방전" };
export default function Page() { return <Suspense fallback={<main className="p-10">불러오는 중…</main>}><Hub /></Suspense>; }
