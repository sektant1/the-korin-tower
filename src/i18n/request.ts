// Configuração do next-intl por requisição (sem prefixo de idioma na URL).
// O plugin em next.config.ts aponta para cá.
import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { LOCALE_COOKIE } from "./config";
import { COUNTRY_HEADERS, detectLocale } from "./detect";

export default getRequestConfig(async () => {
  const [jar, h] = await Promise.all([cookies(), headers()]);
  const locale = detectLocale({
    cookie: jar.get(LOCALE_COOKIE)?.value,
    country: COUNTRY_HEADERS.map((name) => h.get(name)).find(Boolean),
    acceptLanguage: h.get("accept-language"),
  });
  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
    // Datas do site são no fuso de Brasília (desafio do dia, sequências); igual em servidor e cliente.
    timeZone: "America/Sao_Paulo",
  };
});
