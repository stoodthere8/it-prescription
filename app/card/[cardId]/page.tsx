import { notFound } from "next/navigation";
import CardView from "@/components/CardView";
import { cards, casesOfCard, getCard } from "@/lib/data";

export function generateStaticParams() { return cards.map((c) => ({ cardId: c.id })); }
export function generateMetadata({ params }: { params: { cardId: string } }) { const c = getCard(params.cardId); return { title: c ? `${c.title} · IT 처방전` : "IT 처방전" }; }

export default function Page({ params }: { params: { cardId: string } }) {
  const card = getCard(params.cardId);
  if (!card) notFound();
  const siblings = cards.filter((c) => c.stage === card.stage).sort((a, b) => a.order - b.order);
  const idx = siblings.findIndex((c) => c.id === card.id);
  return <CardView card={card} cases={casesOfCard(card.id)} prev={siblings[idx - 1] ?? null} next={siblings[idx + 1] ?? null} />;
}
