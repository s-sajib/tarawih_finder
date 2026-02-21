import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const t = useTranslations();

  return (
    <div className="flex min-h-screen flex-col">
      {/* Hero Section */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 px-4 py-20 text-center text-white">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-[url('/ramadan-bg.svg')] bg-cover bg-center opacity-10" />

        {/* Decorative Stars */}
        <div className="absolute top-10 left-1/4 h-2 w-2 animate-pulse rounded-full bg-amber-300/60" />
        <div className="absolute top-20 right-1/3 h-1.5 w-1.5 animate-pulse rounded-full bg-amber-200/40 delay-300" />
        <div className="absolute top-32 left-1/2 h-1 w-1 animate-pulse rounded-full bg-amber-100/50 delay-700" />

        <div className="relative z-10 max-w-2xl">
          {/* Crescent Moon Icon */}
          <div className="mx-auto mb-6 text-6xl text-amber-300">☪</div>

          <h1 className="mb-2 text-4xl font-bold tracking-tight md:text-5xl">
            {t("app.name")}
          </h1>
          <p className="mb-8 text-lg text-emerald-100/80 md:text-xl">
            {t("app.tagline")}
          </p>

          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button
              size="lg"
              className="bg-amber-500 text-emerald-950 hover:bg-amber-400 font-semibold px-8"
              disabled
            >
              {t("home.filter.all")} — {t("home.loading")}
            </Button>
            <Link href="/add">
              <Button
                size="lg"
                variant="outline"
                className="border-emerald-400 text-emerald-100 hover:bg-emerald-800 px-8"
              >
                {t("nav.addMosque")}
              </Button>
            </Link>
          </div>
        </div>

        {/* Bottom Mosque Silhouette */}
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent" />
      </div>

      {/* Placeholder for Map + List — to be built in Phase 2 */}
      <main className="container mx-auto max-w-5xl px-4 py-8">
        <p className="text-center text-muted-foreground">
          {t("home.loading")}
        </p>
      </main>
    </div>
  );
}
