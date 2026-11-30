import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageBanner } from "@/components/Retro";
import { Playground } from "@/components/workspace/Playground";
import { PAGE_SCENES } from "@/lib/scenes";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("compiler"))("metaTitle") };
}

// Compilador livre: a mesma sala de treino dos desafios, sem desafio. Não há
// testes nem pontos; rascunhos ficam no navegador. PPM P3 renderiza na saída.
export default async function CompiladorPage() {
  const t = await getTranslations("compiler");
  return (
    <div className="playground-page">
      <div>
        <PageBanner title={t("title")} image={PAGE_SCENES.compilador} compact lead={t("lead")} />
      </div>
      <Playground />
    </div>
  );
}
