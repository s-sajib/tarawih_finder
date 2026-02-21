import { createServerClient } from "@/lib/supabase/server";
import type { Mosque } from "@/lib/types";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ id: string; locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const supabase = createServerClient();
  const { data: mosque } = await supabase
    .from("mosques")
    .select("*")
    .eq("id", id)
    .single<Mosque>();

  if (!mosque) {
    return { title: "Mosque Not Found — Tarawih Finder" };
  }

  const typeLabel =
    mosque.tarawih_type === "khatam"
      ? "Khatam"
      : mosque.tarawih_type === "surah"
        ? "Surah"
        : "Surah & Khatam";

  return {
    title: `${mosque.name} — Tarawih Finder`,
    description: `${typeLabel} Tarawih at ${mosque.area}, ${mosque.city}${mosque.qari_name ? ` | Qari: ${mosque.qari_name}` : ""}`,
    openGraph: {
      title: `${mosque.name} — Tarawih Finder`,
      description: `${typeLabel} Tarawih at ${mosque.area}, ${mosque.city}`,
      images: mosque.photo_url ? [mosque.photo_url] : [],
    },
  };
}

export default async function MosqueDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = createServerClient();
  const { data: mosque } = await supabase
    .from("mosques")
    .select("*")
    .eq("id", id)
    .single<Mosque>();

  if (!mosque) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-8 text-center">
        <h1 className="text-2xl font-bold">Mosque not found</h1>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold">
        {mosque.name_bn || mosque.name}
      </h1>
      <p className="text-muted-foreground">
        {mosque.area}, {mosque.city}
      </p>
      {/* Full detail to be built in Phase 3 */}
    </div>
  );
}
