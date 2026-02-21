import { useTranslations } from "next-intl";

export default function AddMosquePage() {
  const t = useTranslations();

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold">{t("add.title")}</h1>
      <p className="mb-8 text-muted-foreground">{t("add.subtitle")}</p>
      {/* Form to be built in Phase 1 */}
      <p className="text-muted-foreground">{t("home.loading")}</p>
    </div>
  );
}
