// Troca de idioma: um <form> com server action, então funciona até sem JavaScript.
// O idioma inicial vem do país/navegador (src/i18n/detect.ts); a escolha aqui vira cookie.
import { getLocale, getTranslations } from "next-intl/server";
import { setLocale } from "@/i18n/actions";
import { HTML_LANG, LOCALE_LABEL, LOCALES } from "@/i18n/config";

export async function LanguageSwitch({ className }: { className?: string }) {
  const [locale, t] = await Promise.all([getLocale(), getTranslations("language")]);
  return (
    <form action={setLocale} className={`lang-switch ${className ?? ""}`} role="group" aria-label={t("label")}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="submit"
          name="locale"
          value={l}
          lang={HTML_LANG[l]}
          aria-pressed={l === locale}
          disabled={l === locale}
          title={LOCALE_LABEL[l]}
          aria-label={LOCALE_LABEL[l]}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </form>
  );
}
