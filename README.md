# StockPilot – správa skladu (DEMO)

Ukážková SaaS aplikácia na správu skladu, produktov, dodávateľov a objednávok pre menšie e-shopy. Projekt do portfólia: **nie je to produkčný systém**, nemá prihlasovanie ani backend a všetky osoby, firmy a objednávky sú fiktívne (e-maily používajú rezervovanú doménu `.example`).

## Funkcie

- **Prehľad** – KPI (produkty, hodnota skladu, objednávky, nízke zásoby), graf vývoja objednávok/tržieb za 30 dní, najpredávanejšie produkty, posledné objednávky a upozornenia na doplnenie.
- **Produkty** – pridanie, úprava, odstránenie, vyhľadávanie (aj bez diakritiky), filter podľa kategórie a stavu zásob, SKU, nákupná/predajná cena, minimálne množstvo.
- **Sklad** – príjem, odpis a ručná úprava množstva s povinným dôvodom; história pohybov (dátum, produkt, pôvodné → nové množstvo, dôvod), prehľad nízkych zásob, hodnota skladu.
- **Objednávky** – zoznam so stavmi, detail so zákazníkom a položkami, vytvorenie novej objednávky, zmena stavu:
  - *Nová → Spracováva sa / Odoslaná / Doručená*: tovar sa odpíše zo skladu (ak ho je dosť).
  - *Zrušená*: už odpísaný tovar sa vráti na sklad.
  - *Doručená* a *Zrušená* sú konečné stavy.
- **Dodávatelia** – správa kontaktov a priradenie produktov.

Dáta sa ukladajú do `localStorage` (kľúč `stockpilot-demo-v1`). Tlačidlo **Obnoviť demo údaje** v bočnom paneli vráti pôvodný stav.

## Technológie

Next.js (App Router) · React · TypeScript · Tailwind CSS · Lucide ikony. Grafy sú vlastné SVG komponenty, bez ďalších knižníc.

## Spustenie

```bash
npm install
npm run dev      # vývoj na http://localhost:3000
npm run build    # produkčný build
npm start
```

## Nasadenie na Vercel

Repozitár stačí importovať vo Verceli: framework sa rozpozná automaticky a nie sú potrebné žiadne premenné prostredia.
