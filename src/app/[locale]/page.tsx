"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Header } from "@/components/layout/Header";
import { MosqueFilters } from "@/components/mosque/MosqueFilters";
import { MosqueList } from "@/components/mosque/MosqueList";
import { MOCK_MOSQUES } from "@/lib/mock-data";
import { TarawihType } from "@/lib/types";

type FilterType = TarawihType | "all";

export default function HomePage() {
  const t = useTranslations();
  const [filter, setFilter] = useState<FilterType>("all");

  const filtered = filter === "all"
    ? MOCK_MOSQUES
    : MOCK_MOSQUES.filter(
        (m) => m.tarawih_type === filter || m.tarawih_type === "both"
      );

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      {/* Hero */}
      <div className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 px-4 py-16 text-center text-white">
        <div className="absolute inset-0 bg-[url('/ramadan-bg.svg')] bg-cover bg-center opacity-10" />

        {/* Decorative stars */}
        <div className="absolute top-10 left-1/4 h-2 w-2 animate-pulse rounded-full bg-amber-300/60" />
        <div className="absolute top-20 right-1/3 h-1.5 w-1.5 animate-pulse rounded-full bg-amber-200/40" />
        <div className="absolute top-32 left-1/2 h-1 w-1 animate-pulse rounded-full bg-amber-100/50" />

        <div className="relative z-10 max-w-2xl">
          <div className="mx-auto mb-4 text-5xl text-amber-300">☪</div>
          <h1 className="mb-2 text-3xl font-bold tracking-tight md:text-4xl">
            {t("app.name")}
          </h1>
          <p className="text-base text-emerald-100/80 md:text-lg">
            {t("app.tagline")}
          </p>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-background to-transparent" />
      </div>

      {/* Content */}
      <main className="container mx-auto max-w-5xl flex-1 px-4 py-6">
        <div className="mb-4 flex items-center justify-between">
          <MosqueFilters activeFilter={filter} onFilterChange={setFilter} />
          <span className="text-sm text-muted-foreground">
            {filtered.length} {t("home.filter.all").toLowerCase()}
          </span>
        </div>

        <MosqueList mosques={filtered} />
      </main>
    </div>
  );
}
