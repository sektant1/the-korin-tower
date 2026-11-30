// Tipagem do next-intl (que reexporta o AppConfig de use-intl): chaves de mensagem e idiomas conferidos pelo TypeScript.
// pt.json é a fonte; en.json deve ter as mesmas chaves (src/i18n/messages.test.ts confere).
import type messages from "./messages/pt.json";
import type { Locale } from "./config";

declare module "use-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
