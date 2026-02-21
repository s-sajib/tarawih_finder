import { useTranslations } from "next-intl";

export default function AboutPage() {
  const t = useTranslations();

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold">{t("about.title")}</h1>
      <p className="text-muted-foreground">{t("about.subtitle")}</p>
      {/* Content to be built in Phase 3 */}
    </div>
  );
}
