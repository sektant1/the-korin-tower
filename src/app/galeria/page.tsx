import type { Metadata } from "next";
import {
  ALL_BUTTONS,
  ButtonWall,
  PageBanner,
  UnderConstruction,
  Window,
} from "@/components/Retro";
import { captionOf, getFanart, listGifArchive } from "@/lib/fanart";
import { PAGE_SCENES } from "@/lib/scenes";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("gallery"))("metaTitle") };
}

export default async function GalleryPage() {
  const [{ gallery, banner, mascot }, archive, t] = await Promise.all([
    getFanart(),
    listGifArchive(),
    getTranslations("gallery"),
  ]);
  const all = [banner, mascot, ...gallery].filter((x): x is string =>
    Boolean(x),
  );

  return (
    <>
      <PageBanner
        title={t("title")}
        image={PAGE_SCENES.galeria}
        lead={t("lead")}
        stats={[
          { n: all.length, label: t("statFanarts") },
          { n: archive.length, label: t("statGifs") },
          { n: ALL_BUTTONS.length, label: t("statButtons") },
        ]}
      />

      <Window title={t("artWindow")}>
        {all.length ? (
          <ul className="gallery">
            {all.map((src) => (
              <li key={src}>
                {/* eslint-disable-next-line @next/next/no-img-element -- GIFs animados, tamanho livre */}
                <img src={src} alt={captionOf(src)} loading="lazy" />
                <span>{captionOf(src)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <UnderConstruction what={t("noArt")} />
        )}
      </Window>

      <Window title={t("buttonsWindow", { n: ALL_BUTTONS.length })}>
        <p className="dim small">
          {t.rich("buttonsText", { link: (chunks) => <a href="/buttons/CREDITS.txt">{chunks}</a> })}
        </p>
        <ButtonWall kinds={ALL_BUTTONS} className="buttons-88-all" />
      </Window>

      <Window title={t("gifsWindow", { n: archive.length })}>
        <ul className="gallery">
          {archive.map((src) => (
            <li key={src}>
              {/* eslint-disable-next-line @next/next/no-img-element -- GIFs animados, tamanho livre */}
              <img src={src} alt={captionOf(src)} loading="lazy" />
              <span>{captionOf(src)}</span>
            </li>
          ))}
        </ul>
      </Window>
    </>
  );
}
