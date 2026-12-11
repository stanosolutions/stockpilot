import type { MovementType, Order, OrderStatus, Product } from "./types";

const eur = new Intl.NumberFormat("sk-SK", { style: "currency", currency: "EUR" });
const eurShort = new Intl.NumberFormat("sk-SK", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("sk-SK");
const dateFmt = new Intl.DateTimeFormat("sk-SK", { day: "numeric", month: "numeric", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("sk-SK", { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const formatEur = (v: number) => eur.format(v);
export const formatEurShort = (v: number) => eurShort.format(v);
export const formatNum = (v: number) => num.format(v);
export const formatDate = (iso: string) => dateFmt.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTimeFmt.format(new Date(iso));

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const isLow = (p: Product) => p.quantity < p.minQuantity;
export const orderTotal = (o: Order) => o.items.reduce((s, i) => s + i.price * i.quantity, 0);

export const STATUS_LABEL: Record<OrderStatus, string> = {
  nova: "Nová",
  spracovava: "Spracováva sa",
  odoslana: "Odoslaná",
  dorucena: "Doručená",
  zrusena: "Zrušená",
};
export const STATUS_ORDER: OrderStatus[] = ["nova", "spracovava", "odoslana", "dorucena", "zrusena"];

/** Povolené prechody: len dopredu, zrušiť sa dá kým nie je doručená. */
export function nextStatuses(s: OrderStatus): OrderStatus[] {
  if (s === "dorucena" || s === "zrusena") return [];
  const flow: OrderStatus[] = ["nova", "spracovava", "odoslana", "dorucena"];
  return [...flow.slice(flow.indexOf(s) + 1), "zrusena"];
}

export const MOVEMENT_LABEL: Record<MovementType, string> = {
  prijem: "Príjem",
  vydaj: "Odpis",
  uprava: "Úprava",
  objednavka: "Objednávka",
  storno: "Storno",
};

export const CATEGORIES = ["Elektronika", "Domácnosť", "Kancelária", "Šport", "Kozmetika"];

/** Slovenské tvary: 1 produkt, 2–4 produkty, 0/5+ produktov */
export const plural = (n: number, one: string, few: string, many: string) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);

/** "12,50" aj "12.50" → 12.5; prázdny vstup → NaN */
export const parseNum = (s: string) => (s.trim() === "" ? NaN : Number(s.trim().replace(/\s/g, "").replace(",", ".")));

export const normalize =(s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
