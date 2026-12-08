import Link from "next/link";
export default function NotFound() {
  return (<main className="mx-auto max-w-[760px] px-5 py-20"><h1 className="text-4xl">찾는 페이지가 없어요</h1><p className="mt-4 text-lg text-mute">주소가 바뀌었거나 없는 카드일 수 있어요.</p><div className="mt-6 flex gap-3"><Link className="btn" href="/hub?stage=2">전체 카드 보기</Link><Link className="btn-ghost" href="/">처음으로</Link></div></main>);
}
