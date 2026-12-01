import { getLocale } from "next-intl/server";
import { Press_Start_2P } from "next/font/google";
import { HTML_LANG } from "@/i18n/config";

const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-pixel",
  display: "swap",
});

// Aplica o Modo Sanidade antes da primeira pintura (evita um flash de animação).
const EARLY = `try{var s=JSON.parse(localStorage.getItem('korin:settings')||'{}');document.documentElement.dataset.sanity=s.sanity?'on':'off'}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html
      lang={HTML_LANG[locale]}
      className={pixel.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY }} />
        {/* C, C++ e Rust rodam no Compiler Explorer: conexão aberta antes do primeiro :run. */}
        <link rel="preconnect" href="https://godbolt.org" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://cdn.jsdelivr.net" />
      </head>
      <body>{children}</body>
    </html>
  );
}
