"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { TarawihType } from "@/lib/types";

type FilterType = TarawihType | "all";

interface MosqueFiltersProps {
  activeFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
}

const FILTERS: FilterType[] = ["all", "surah", "khatam"];

export function MosqueFilters({ activeFilter, onFilterChange }: MosqueFiltersProps) {
  const t = useTranslations();

  return (
    <div className="flex gap-2">
      {FILTERS.map((filter) => (
        <Button
          key={filter}
          size="sm"
          variant={activeFilter === filter ? "default" : "outline"}
          onClick={() => onFilterChange(filter)}
          className="text-sm"
        >
          {filter === "all" ? t("home.filter.all") : t(`home.filter.${filter}`)}
        </Button>
      ))}
    </div>
  );
}
