"use client";
import type { Answers } from "./types";
const KEY = "itrx.answers.v1";
export function saveAnswers(a: Answers) { try { sessionStorage.setItem(KEY, JSON.stringify(a)); } catch {} }
export function loadAnswers(): Answers | null { try { const v = sessionStorage.getItem(KEY); return v ? (JSON.parse(v) as Answers) : null; } catch { return null; } }
export function clearAnswers() { try { sessionStorage.removeItem(KEY); } catch {} }
