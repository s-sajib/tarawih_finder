"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, User } from "lucide-react";
import { Mosque } from "@/lib/types";
import { MARKER_COLORS } from "@/constants";

interface MosqueCardProps {
  mosque: Mosque;
}

export function MosqueCard({ mosque }: MosqueCardProps) {
  const t = useTranslations();

  const typeColor = MARKER_COLORS[mosque.tarawih_type === "both" ? "both" : mosque.tarawih_type];

  return (
    <Link href={`/mosque/${mosque.id}`}>
      <Card className="transition-shadow hover:shadow-md">
        <CardContent className="flex gap-4 p-4">
          {/* Color indicator */}
          <div
            className="mt-1 h-3 w-3 shrink-0 rounded-full"
            style={{ backgroundColor: typeColor }}
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="truncate font-semibold text-foreground">
                {mosque.name_bn || mosque.name}
              </h3>
              <Badge
                variant="secondary"
                className="shrink-0 text-xs"
              >
                {t(`mosque.tarawihType.${mosque.tarawih_type}`)}
              </Badge>
            </div>

            <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{mosque.address}, {mosque.area}</span>
            </div>

            {mosque.qari_name && (
              <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                <User className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {t("mosque.qari")}: {mosque.qari_name}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
