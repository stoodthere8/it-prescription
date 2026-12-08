import cardsJson from "@/data/cards.json";
import casesJson from "@/data/cases.json";
import signalsJson from "@/data/signals.json";
import type { Card, Case, Signal } from "./types";

export const cards = cardsJson as unknown as Card[];
export const cases = casesJson as unknown as Case[];
export const signals = signalsJson as unknown as Signal[];

export const getCard = (id: string) => cards.find((c) => c.id === id);
export const cardsOfStage = (stage: number) => cards.filter((c) => c.stage === stage).sort((a, b) => a.order - b.order);
export const casesOfCard = (id: string) => cases.filter((c) => c.cardId === id);
