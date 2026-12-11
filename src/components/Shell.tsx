"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Boxes, ClipboardList, LayoutDashboard, Menu, Package, RotateCcw, Truck, X } from "lucide-react";
import { StoreProvider, useStore } from "@/lib/store";
import { isLow } from "@/lib/format";
import { ConfirmDialog, LoadingScreen, ToastProvider, cx, useToast } from "./ui";

const NAV = [
  { href: "/", label: "Prehľad", icon: LayoutDashboard },
  { href: "/produkty", label: "Produkty", icon: Package },
  { href: "/sklad", label: "Sklad", icon: Boxes },
  { href: "/objednavky", label: "Objednávky", icon: ClipboardList },
  { href: "/dodavatelia", label: "Dodávatelia", icon: Truck },
];

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <ToastProvider>
        <Frame>{children}</Frame>
      </ToastProvider>
    </StoreProvider>
  );
}

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-900/30">
        <svg viewBox="0 0 24 24" className="size-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 17 9 11l4 4 8-8" />
          <path d="M15 7h6v6" />
        </svg>
      </span>
      <span className="text-lg font-extrabold tracking-tight text-white">
        Stock<span className="text-emerald-400">Pilot</span>
      </span>
    </Link>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { db, resetDemo } = useStore();
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const lowCount = db?.products.filter(isLow).length ?? 0;
  const newOrders = db?.orders.filter((o) => o.status === "nova").length ?? 0;
  const badges: Record<string, number> = { "/sklad": lowCount, "/objednavky": newOrders };

  const nav = (
    <nav className="flex flex-col gap-1" aria-label="Hlavná navigácia">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setMenuOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cx(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
              active ? "bg-white/10 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]" : "text-navy-200/80 hover:bg-white/5 hover:text-white",
            )}
          >
            <Icon className={cx("size-[18px]", active ? "text-emerald-400" : "text-navy-200/60 group-hover:text-navy-200")} />
            <span className="flex-1">{label}</span>
            {badges[href] > 0 && (
              <span className={cx("num rounded-full px-2 py-0.5 text-[11px] font-bold", href === "/sklad" ? "bg-orange-500/90 text-white" : "bg-emerald-500/90 text-white")}>
                {badges[href]}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const sidebarFooter = (
    <div className="space-y-3">
      <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-orange-500 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white">DEMO</span>
          <span className="text-xs font-semibold text-white">Ukážková verzia</span>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-navy-200/70">
          Údaje sú vymyslené a ukladajú sa len vo vašom prehliadači (localStorage).
        </p>
        <button onClick={() => setConfirmReset(true)} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300">
          <RotateCcw className="size-3.5" /> Obnoviť demo údaje
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="sidebar-grid fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between bg-navy-900 px-4 py-6 lg:flex">
        <div className="space-y-8">
          <div className="px-2"><Logo /></div>
          {nav}
        </div>
        {sidebarFooter}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy-900 px-4 py-3 lg:hidden">
        <Logo />
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-orange-500 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white">DEMO</span>
          <button onClick={() => setMenuOpen(true)} className="rounded-lg p-2 text-white hover:bg-white/10" aria-label="Otvoriť menu">
            <Menu className="size-5" />
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setMenuOpen(false)} />
          <aside className="sidebar-grid absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col justify-between bg-navy-900 px-4 py-5 animate-[fade_.15s_ease-out]">
            <div className="space-y-8">
              <div className="flex items-center justify-between px-2">
                <Logo />
                <button onClick={() => setMenuOpen(false)} className="rounded-lg p-1.5 text-white hover:bg-white/10" aria-label="Zavrieť menu"><X className="size-5" /></button>
              </div>
              {nav}
            </div>
            {sidebarFooter}
          </aside>
        </div>
      )}

      <div className="border-b border-orange-200 bg-orange-50 px-4 py-2 text-center text-xs font-medium text-orange-800 sm:px-8">
        <strong className="font-bold">DEMO režim</strong> · ukážková aplikácia do portfólia bez prihlasovania, všetky osoby a objednávky sú fiktívne.
      </div>

      <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{db ? children : <LoadingScreen />}</main>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Obnoviť demo údaje?"
        message="Všetky vaše zmeny v produktoch, sklade, objednávkach a dodávateľoch sa vymažú a načítajú sa pôvodné ukážkové údaje."
        confirmLabel="Obnoviť údaje"
        danger
        onConfirm={() => {
          resetDemo();
          setConfirmReset(false);
          setMenuOpen(false);
          toast("success", "Demo údaje boli obnovené.");
        }}
      />
    </div>
  );
}
