import type { Metadata } from "next";
import { Gif } from "@/components/Gif";
import { GIFS } from "@/lib/gifs";
import {
  ALL_BUTTONS,
  Blink,
  Button88,
  ButtonWall,
  PageBanner,
  BallDivider,
  Window,
} from "@/components/Retro";
import { siteUrl } from "@/lib/site-url";
import { PAGE_SCENES } from "@/lib/scenes";
import { getTranslations } from "next-intl/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("about"))("metaTitle") };
}

export default async function AboutPage() {
  const [url, t] = await Promise.all([siteUrl(), getTranslations("about")]);
  const snippet = `<a href="${url}"><img src="${url}/korin-88x31.svg" width="88" height="31" alt="The Korin Tower"></a>`;
  return (
    <>
      <PageBanner
        title={t("title")}
        image={PAGE_SCENES.sobre}
        lead={t("lead")}
      />
      <div className="two-col">
        <Window title="me.bmp">
          <div className="photo-frame">
            <Gif gif={GIFS.gokuStand} height={170} alt={t("photoAlt")} />
          </div>
          <p className="center small">
            <Blink>{t("master")}</Blink>
          </p>
        </Window>
        <Window title={t("readme")}>
          <p>{t("p1")}</p>
          <p>{t("p2")}</p>
          <p>{t("likes")}</p>
          <ul className="star-list">
            <li>C++</li>
            <li>Tarkov</li>
            <li>S.T.A.L.K.E.R</li>
            <li>Game Engines</li>
            <li>Dragon Ball</li>
          </ul>
        </Window>
      </div>
      <BallDivider />
      <div className="two-col">
        <Window title={t("buttonFile")}>
          <div id="botao" className="link-back">
            <Button88 kind="korin" />
            <p className="small">{t("linkWithButton")}</p>
            <textarea
              className="stdin98 snippet"
              readOnly
              rows={3}
              defaultValue={snippet}
              aria-label={t("buttonHtml")}
            />
          </div>
        </Window>
        <Window title="links.txt">
          <ul className="star-list">
            <li>
              <a href="https://raytracing.github.io/" rel="noopener noreferrer">
                Ray Tracing in One Weekend
              </a>
            </li>
            <li>
              <a
                href="https://doc.rust-lang.org/nomicon/"
                rel="noopener noreferrer"
              >
                The Rustonomicon
              </a>
            </li>
            <li>
              <a
                href="https://craftinginterpreters.com/"
                rel="noopener noreferrer"
              >
                Crafting Interpreters
              </a>
            </li>
            <li>
              <a
                href="https://iquilezles.org/articles/"
                rel="noopener noreferrer"
              >
                {t("quilez")}
              </a>
            </li>
          </ul>
        </Window>
      </div>
      <Window title={t("buttonsFile")}>
        <ButtonWall kinds={ALL_BUTTONS} />
        <p className="dim small center">
          {t.rich("credits", {
            link: (chunks) => (
              <a href="https://www.tboyonline.com" rel="noopener noreferrer">
                {chunks}
              </a>
            ),
          })}
        </p>
      </Window>
    </>
  );
}
