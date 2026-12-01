import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SiteShell } from "@/components/SiteShell";
import { GIFS } from "@/lib/gifs";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: { default: "The Korin Tower", template: "%s :: The Korin Tower" },
    description: t("description"),
    icons: { icon: GIFS.sphere.src },
    alternates: { types: { "application/rss+xml": "/feed.xml" } },
  };
}

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
