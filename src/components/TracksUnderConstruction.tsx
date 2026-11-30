import Link from "next/link";
import { useTranslations } from "next-intl";
import { PageBanner, UnderConstruction, Window } from "@/components/Retro";
import { PAGE_SCENES } from "@/lib/scenes";

/** Trilhas desligadas: a página fica no ar, em obras. */
export function TracksUnderConstruction() {
  const t = useTranslations("tracks");
  return (
    <>
      <PageBanner
        title={t("title")}
        image={PAGE_SCENES.detonados}
        lead={t("lead")}
      />
      <Window title={t("file")}>
        <UnderConstruction what={t("rebuilding")} />
        <p>{t.rich("meanwhile", { link: (chunks) => <Link href="/desafios">{chunks}</Link> })}</p>
      </Window>
    </>
  );
}
