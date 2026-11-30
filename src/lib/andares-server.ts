import "server-only";
import { cache } from "react";
import { getLocale } from "@/i18n/server";
import { loadAndares } from "@/lib/andares-load";
import { viewAndares, type AndarView } from "@/lib/andares";

/** Andares do Registro (conteudo/andares), lidos uma vez por requisição. */
export const getAndares = cache(() => loadAndares(process.cwd(), { checkImages: false }));

/** Andares no idioma da requisição. */
export const getAndarViews = cache(async (): Promise<AndarView[]> => viewAndares(await getAndares(), await getLocale()));
