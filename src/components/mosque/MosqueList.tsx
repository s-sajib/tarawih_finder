"use client";

import { useTranslations } from "next-intl";
import { Mosque } from "@/lib/types";
import { MosqueCard } from "./MosqueCard";

interface MosqueListProps {
  mosques: Mosque[];
}

export function MosqueList({ mosques }: MosqueListProps) {
  const t = useTranslations();

  if (mosques.length === 0) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        {t("home.noMosques")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {mosques.map((mosque) => (
        <MosqueCard key={mosque.id} mosque={mosque} />
      ))}
    </div>
  );
}
