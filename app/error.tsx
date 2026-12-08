"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (<main className="mx-auto max-w-[760px] px-5 py-20"><span className="chip bg-sand">일시적인 문제</span><h1 className="mt-4 text-4xl">잠시 문제가 생겼어요</h1><p className="mt-4 text-lg text-mute">입력하신 내용은 그대로예요. 다시 시도해 주세요.</p><div className="mt-6 flex gap-3"><button className="btn" onClick={reset}>다시 시도</button><a className="btn-ghost" href="/">처음으로</a></div></main>);
}
