import type { Db, Movement, Order, OrderItem, OrderStatus, Product, Supplier } from "./types";

// Všetky údaje sú vymyslené. E-maily používajú rezervovanú doménu .example.

const suppliers: Supplier[] = [
  { id: "sup-1", name: "TechNova Distribution s.r.o.", contactPerson: "Martin Hudec", email: "obchod@technova.example", phone: "+421 900 000 101", address: "Priemyselná 12, 821 09 Bratislava", ico: "50000101", note: "Dodanie do 3 pracovných dní." },
  { id: "sup-2", name: "Domus Trade s.r.o.", contactPerson: "Lucia Bartošová", email: "objednavky@domustrade.example", phone: "+421 900 000 202", address: "Kragujevská 4, 010 01 Žilina", ico: "50000202", note: "Minimálna objednávka 150 €." },
  { id: "sup-3", name: "PaperLine Slovakia s.r.o.", contactPerson: "Peter Varga", email: "info@paperline.example", phone: "+421 900 000 303", address: "Južná trieda 48, 040 01 Košice", ico: "50000303", note: "" },
  { id: "sup-4", name: "ActiveGear CZ s.r.o.", contactPerson: "Tereza Nováková", email: "sales@activegear.example", phone: "+420 700 000 404", address: "Vídeňská 89, 639 00 Brno", ico: "50000404", note: "Fakturácia v EUR." },
  { id: "sup-5", name: "GreenBeauty Labs s.r.o.", contactPerson: "Zuzana Mikulová", email: "b2b@greenbeauty.example", phone: "+421 900 000 505", address: "Štúrova 21, 949 01 Nitra", ico: "50000505", note: "Prírodná kozmetika, šarže s DMT." },
];

type P = [name: string, sku: string, category: string, price: number, cost: number, qty: number, min: number, sup: string | null];
const productRows: P[] = [
  ["Bezdrôtové slúchadlá AirTone Pro", "EL-1001", "Elektronika", 89.9, 52, 34, 10, "sup-1"],
  ["USB-C nabíjačka GaN 65 W", "EL-1002", "Elektronika", 39.9, 21.5, 6, 15, "sup-1"],
  ["Powerbanka 20 000 mAh", "EL-1003", "Elektronika", 44.9, 24.8, 27, 12, "sup-1"],
  ["Bluetooth reproduktor Pebble", "EL-1004", "Elektronika", 59.0, 33.4, 18, 8, "sup-1"],
  ["Smart hodinky Pulse S2", "EL-1005", "Elektronika", 129.0, 78.0, 3, 6, "sup-1"],
  ["Opletený kábel USB-C 2 m", "EL-1006", "Elektronika", 14.9, 4.2, 112, 40, "sup-1"],
  ["Keramický hrnček Nordic 350 ml", "DO-2001", "Domácnosť", 12.9, 4.9, 64, 20, "sup-2"],
  ["Bambusová doska na krájanie", "DO-2002", "Domácnosť", 24.5, 11.2, 22, 10, "sup-2"],
  ["Aromatický difuzér Mist", "DO-2003", "Domácnosť", 49.9, 26.0, 9, 8, "sup-2"],
  ["Ľanové obrúsky, sada 4 ks", "DO-2004", "Domácnosť", 19.9, 8.1, 0, 10, "sup-2"],
  ["Sklenená fľaša 750 ml", "DO-2005", "Domácnosť", 16.9, 6.3, 41, 15, "sup-2"],
  ["Zápisník A5 bodkovaný", "KA-3001", "Kancelária", 11.9, 3.8, 86, 30, "sup-3"],
  ["Ergonomická podložka pod myš", "KA-3002", "Kancelária", 22.9, 9.6, 14, 10, "sup-3"],
  ["Hliníkový stojan na notebook", "KA-3003", "Kancelária", 54.9, 27.5, 11, 6, "sup-3"],
  ["Gélové perá, sada 6 ks", "KA-3004", "Kancelária", 8.9, 2.6, 9, 25, "sup-3"],
  ["Joga podložka 6 mm", "SP-4001", "Šport", 34.9, 15.7, 25, 10, "sup-4"],
  ["Športová fľaša 1 l", "SP-4002", "Šport", 18.9, 7.4, 48, 20, "sup-4"],
  ["Odporové gumy, sada 5 ks", "SP-4003", "Šport", 24.9, 9.9, 7, 12, "sup-4"],
  ["Bežecký pás na mobil", "SP-4004", "Šport", 15.9, 5.5, 31, 10, "sup-4"],
  ["Prírodný balzam na pery", "KO-5001", "Kozmetika", 5.9, 1.9, 140, 40, "sup-5"],
  ["Pleťové sérum s vitamínom C", "KO-5002", "Kozmetika", 27.9, 10.5, 19, 15, "sup-5"],
  ["Tuhý šampón Levanduľa", "KO-5003", "Kozmetika", 11.5, 4.1, 12, 20, "sup-5"],
  ["Bambusová zubná kefka", "KO-5004", "Kozmetika", 3.9, 0.9, 210, 60, "sup-5"],
  ["Darčeková sada Relax", "KO-5005", "Kozmetika", 39.9, 18.0, 16, 5, null],
];

const firstNames = ["Jana", "Peter", "Martina", "Tomáš", "Katarína", "Michal", "Lucia", "Juraj", "Simona", "Marek", "Veronika", "Andrej", "Zuzana", "Filip", "Monika", "Daniel"];
const lastNamesM = ["Kováč", "Horváth", "Varga", "Tóth", "Nagy", "Baláž", "Molnár", "Szabó", "Lukáč", "Kráľ"];
const lastNamesF = ["Kováčová", "Horváthová", "Vargová", "Tóthová", "Nagyová", "Balážová", "Molnárová", "Szabóová", "Lukáčová", "Kráľová"];
const cities = ["Bratislava", "Košice", "Žilina", "Banská Bystrica", "Nitra", "Trnava", "Prešov", "Trenčín", "Poprad", "Martin"];
const streets = ["Hlavná", "Školská", "Záhradná", "Mierová", "Lipová", "Sadová", "Krátka", "Hviezdoslavova"];
const femaleNames = new Set(["Jana", "Martina", "Katarína", "Lucia", "Simona", "Veronika", "Zuzana", "Monika"]);

const ascii = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Deterministický generátor, aby demo vyzeralo pri každom resete rovnako. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeed(now = new Date()): Db {
  const rnd = mulberry32(20261211);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)];
  const DAY = 86_400_000;

  const products: Product[] = productRows.map(([name, sku, category, price, cost, quantity, minQuantity, sup], i) => ({
    id: `prd-${i + 1}`,
    name, sku, category, price, cost, quantity, minQuantity,
    supplierId: sup,
  }));

  // obľúbenejšie produkty majú vyššiu váhu
  const weights = products.map((p) => (p.price < 20 ? 3 : p.price < 60 ? 2 : 1));
  const weighted = products.flatMap((p, i) => Array(weights[i]).fill(p) as Product[]);

  const orders: Order[] = [];
  const ORDER_COUNT = 64;
  for (let n = 0; n < ORDER_COUNT; n++) {
    // viac objednávok v posledných týždňoch
    const ageDays = Math.pow(rnd(), 1.25) * 44;
    const created = new Date(now.getTime() - ageDays * DAY - rnd() * 3_600_000);
    created.setHours(8 + Math.floor(rnd() * 13), Math.floor(rnd() * 60));
    if (created > now) created.setTime(now.getTime() - 3_600_000);

    const items: OrderItem[] = [];
    const lines = 1 + Math.floor(rnd() * 3);
    for (let l = 0; l < lines; l++) {
      const p = pick(weighted);
      if (items.some((it) => it.productId === p.id)) continue;
      items.push({ productId: p.id, name: p.name, sku: p.sku, price: p.price, quantity: 1 + Math.floor(rnd() * (p.price < 20 ? 4 : 2)) });
    }

    let status: OrderStatus;
    if (rnd() < 0.07 && ageDays > 1) status = "zrusena";
    else if (ageDays < 1.2) status = rnd() < 0.7 ? "nova" : "spracovava";
    else if (ageDays < 3) status = rnd() < 0.5 ? "spracovava" : "odoslana";
    else if (ageDays < 7) status = rnd() < 0.4 ? "odoslana" : "dorucena";
    else status = "dorucena";

    const history: Order["history"] = [{ status: "nova", date: created.toISOString() }];
    const flow: OrderStatus[] = status === "zrusena" ? ["zrusena"] : (["spracovava", "odoslana", "dorucena"] as OrderStatus[]).slice(0, ["nova", "spracovava", "odoslana", "dorucena"].indexOf(status));
    let t = created.getTime();
    for (const s of flow) {
      t = Math.min(t + (0.3 + rnd() * 1.2) * DAY, now.getTime() - 60_000);
      history.push({ status: s, date: new Date(t).toISOString() });
    }

    const first = pick(firstNames);
    const last = femaleNames.has(first) ? pick(lastNamesF) : pick(lastNamesM);
    const city = pick(cities);
    orders.push({
      id: `ord-${n + 1}`,
      number: "",
      createdAt: created.toISOString(),
      customer: {
        name: `${first} ${last}`,
        email: `${ascii(first)}.${ascii(last)}@email.example`,
        phone: `+421 9${Math.floor(10 + rnd() * 89)} ${Math.floor(100 + rnd() * 899)} ${Math.floor(100 + rnd() * 899)}`,
        address: `${pick(streets)} ${1 + Math.floor(rnd() * 80)}, ${city}`,
      },
      items,
      status,
      stockDeducted: status === "spracovava" || status === "odoslana" || status === "dorucena",
      history,
      note: "",
    });
  }
  orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const year = now.getFullYear();
  orders.forEach((o, i) => (o.number = `OBJ-${year}-${String(1201 + i).padStart(4, "0")}`));
  orders.reverse();

  // História pohybov: generujeme udalosti a dopočítame stavy spätne od aktuálneho množstva,
  // aby "pôvodné → nové" sedelo s dnešným stavom skladu.
  type Ev = { date: string; productId: string; type: "objednavka" | "prijem" | "vydaj"; delta: number; reason: string };
  const events: Ev[] = [];
  for (const o of orders) {
    if (!o.stockDeducted) continue;
    const date = o.history[1]?.date ?? o.createdAt;
    for (const it of o.items) events.push({ date, productId: it.productId, type: "objednavka", delta: -it.quantity, reason: `Objednávka ${o.number}` });
  }
  for (const p of products) {
    const receipts = 1 + Math.floor(rnd() * 2);
    for (let r = 0; r < receipts; r++) {
      const d = new Date(now.getTime() - (2 + rnd() * 40) * DAY);
      d.setHours(7 + Math.floor(rnd() * 4), Math.floor(rnd() * 60));
      events.push({ date: d.toISOString(), productId: p.id, type: "prijem", delta: Math.max(5, Math.round(p.minQuantity * (1 + rnd() * 1.5))), reason: `Dodávka – faktúra FA-${year}-${Math.floor(1000 + rnd() * 8999)}` });
    }
  }
  const damaged = ["DO-2001", "EL-1006", "SP-4002"];
  damaged.forEach((sku, i) => {
    const p = products.find((x) => x.sku === sku)!;
    events.push({ date: new Date(now.getTime() - (5 + i * 6) * DAY).toISOString(), productId: p.id, type: "vydaj", delta: -(1 + i), reason: i === 1 ? "Reklamácia – vadný kus" : "Poškodenie pri manipulácii" });
  });
  events.sort((a, b) => b.date.localeCompare(a.date));

  const running = new Map(products.map((p) => [p.id, p.quantity]));
  const movements: Movement[] = [];
  events.forEach((e, i) => {
    const p = products.find((x) => x.id === e.productId)!;
    const after = running.get(p.id)!;
    const before = after - e.delta;
    if (before < 0) return; // príjem by viedol k zápornému stavu – vynecháme
    running.set(p.id, before);
    movements.push({ id: `mov-${i + 1}`, date: e.date, productId: p.id, productName: p.name, sku: p.sku, type: e.type, before, after, reason: e.reason });
  });

  return { version: 1, products, suppliers: structuredClone(suppliers), orders, movements };
}
