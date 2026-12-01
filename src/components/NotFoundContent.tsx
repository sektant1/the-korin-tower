import Link from "next/link";
import { useTranslations } from "next-intl";
import { PAGE_SCENES } from "@/lib/scenes";
import { Blink, PageBanner } from "@/components/Retro";

export function NotFoundContent() {
  const t = useTranslations("notFound");
  return (
    <>
      <PageBanner
        title={t("title")}
        image={PAGE_SCENES.naoEncontrado}
        kicker={t("kicker")}
        lead={t("lead")}
      >
        <p className="page-banner-extra">
          <Link href="/" className="btn-start">
            <Blink>{t("back")}</Blink>
          </Link>
        </p>
      </PageBanner>
    </>
  );
}
