import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "IT 처방전 (베타)", description: "우리 회사의 IT 병목을 진단하고, 비슷한 회사의 해결 사례를 읽어 보세요.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+KR:wght@400;500;700&family=Noto+Sans+KR:wght@800;900&display=swap" />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-lime focus:p-3">본문으로 건너뛰기</a>
        <header className="flex h-[76px] items-center justify-between border-b border-line bg-paper px-5 md:px-16">
          <Link href="/" className="flex items-center gap-3">
            <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#03061C" /><path d="M16 7v18M7 16h18" stroke="#B6FF00" strokeWidth="4" strokeLinecap="round" /></svg>
            <span className="font-head text-2xl font-black tracking-[-0.04em]">IT 처방전</span>
            <span className="chip bg-limetint text-ink">베타</span>
          </Link>
          <Link href="/survey" className="font-mono text-sm underline">처음부터 다시</Link>
        </header>
        <div id="main">{children}</div>
        <footer className="mt-16 border-t border-line bg-sand px-5 py-8 text-sm text-mute md:px-16">
          <p>이 서비스는 일반 정보를 제공하며 법률·투자·보안에 대한 전문 조언이 아닙니다. 사례는 조건이 달라 그대로 적용되지 않을 수 있습니다.</p>
          <p className="mt-2 font-mono text-xs">AI는 사례 요약과 적용 문장 작성에만 쓰이고, 진단 결과는 정해진 규칙으로 계산합니다. · <Link href="/privacy" className="underline">개인정보 안내</Link></p>
        </footer>
      </body>
    </html>
  );
}
