import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageBanner, Window } from "@/components/Retro";
import { SettingsForm } from "./SettingsForm";
import { PAGE_SCENES } from "@/lib/scenes";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("settings"))("metaTitle") };
}

export default async function ConfigPage() {
  const t = await getTranslations("settings");
  return (
    <>
      <PageBanner title={t("title")} image={PAGE_SCENES.opcoes} lead={t("lead")} sub={t("sub")} />
      <Window title={t("panel")}>
        <SettingsForm />
      </Window>
    </>
  );
}
