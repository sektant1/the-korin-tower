// Conteúdo "editorial" do portal. Edite à vontade: cada texto vem nos dois idiomas do site.
import type { Locale } from "@/i18n/config";

export type Localized = Record<Locale, string>;

/** Mural de novidades da home (mais recente primeiro). `date` em "AAAA-MM-DD". */
export const NEWS: { date: string; text: Localized }[] = [
  {
    date: "2026-11-30",
    text: {
      pt: "O site agora fala inglês: interface, desafios e Biblioteca. Troque o idioma no canto do cabeçalho.",
      en: "The site now speaks English: interface, challenges and Library. Switch languages in the header corner.",
    },
  },
  {
    date: "2026-11-25",
    text: {
      pt: "Avatares de perfil e conquistas com aviso na tela. Cada conquista libera um avatar, e algumas são segredo.",
      en: "Profile avatars and on-screen achievement alerts. Every achievement unlocks an avatar, and some are secret.",
    },
  },
  {
    date: "2026-11-12",
    text: {
      pt: "16 desafios novos e 8 andares: agora são 5 resolvidos para subir. CLI com korin next, korin status e instalação em uma linha.",
      en: "16 new challenges and 8 floors: now it takes 5 solved to climb. CLI with korin next, korin status and a one-line install.",
    },
  },
  {
    date: "2026-11-11",
    text: {
      pt: "CLI korin: resolva no seu editor e envie pelo terminal. Nova categoria LeetCode, com o número de cada problema.",
      en: "korin CLI: solve in your own editor and submit from the terminal. New LeetCode category, with each problem's number.",
    },
  },
  {
    date: "2026-11-11",
    text: { pt: "Compilador livre em /compilador, sem desafio.", en: "Free-form compiler at /compilador, no challenge required." },
  },
  {
    date: "2026-11-11",
    text: {
      pt: "Desafio do dia com bônus, recordes de menor código e mais rápido, perfil público e feed RSS.",
      en: "Daily challenge with a bonus, shortest-code and fastest records, public profiles and an RSS feed.",
    },
  },
  {
    date: "2026-11-11",
    text: { pt: "Game Dev: C/C++ com raylib e SDL2 rodando no navegador.", en: "Game Dev: C/C++ with raylib and SDL2 running in the browser." },
  },
  {
    date: "2026-11-11",
    text: {
      pt: "Trilhas, guestbook, comentários, medalhas e soluções dos outros jogadores.",
      en: "Tracks, guestbook, comments, medals and other players' solutions.",
    },
  },
  {
    date: "2026-11-10",
    text: {
      pt: "11 desafios novos: hash table, malloc first-fit, BigInt, LRU, Dijkstra e 3 shaders.",
      en: "11 new challenges: hash table, first-fit malloc, BigInt, LRU, Dijkstra and 3 shaders.",
    },
  },
  {
    date: "2026-11-10",
    text: { pt: "Contas por convite. Progresso, rascunhos e Hall of Fame.", en: "Invite-only accounts. Progress, drafts and Hall of Fame." },
  },
  { date: "2026-11-10", text: { pt: "A torre está no ar.", en: "The tower is live." } },
];

/** "Você sabia?": um por visita, sorteado no servidor. Markdown. */
export const FACTS: Localized[] = [
  {
    pt: "C nasceu no Bell Labs no começo dos anos 70, para reescrever o Unix.",
    en: "C was born at Bell Labs in the early 1970s, to rewrite Unix.",
  },
  {
    pt: "`malloc` quase nunca pede memória ao sistema a cada chamada: ele reaproveita blocos e só às vezes chama `brk`/`mmap`.",
    en: "`malloc` almost never asks the OS for memory on every call: it reuses blocks and only occasionally calls `brk`/`mmap`.",
  },
  {
    pt: "O CHIP-8 tem só 35 instruções. É o emulador perfeito para começar.",
    en: "The CHIP-8 has only 35 instructions. It's the perfect first emulator.",
  },
  {
    pt: "Em x86-64, `xor eax, eax` é o jeito mais curto de zerar um registrador, e ainda zera os 32 bits de cima de `rax`.",
    en: "On x86-64, `xor eax, eax` is the shortest way to zero a register, and it clears the upper 32 bits of `rax` too.",
  },
  {
    pt: "Um ray tracer simples cabe em menos de 100 linhas de C. O de Andrew Kensler cabia no verso de um cartão de visita!",
    en: "A simple ray tracer fits in under 100 lines of C. Andrew Kensler's fit on the back of a business card!",
  },
  {
    pt: "No Rust, `Vec<T>` vazio não aloca nada: o ponteiro é `NonNull::dangling()`.",
    en: "In Rust, an empty `Vec<T>` allocates nothing: its pointer is `NonNull::dangling()`.",
  },
  {
    pt: "`-fsanitize=address` encontra use-after-free e buffer overflow em tempo de execução, com uma pilha bonitinha.",
    en: "`-fsanitize=address` catches use-after-free and buffer overflows at runtime, with a nice stack trace.",
  },
  {
    pt: "Shaders rodam a mesma função para cada pixel, em paralelo, sem saber o que os vizinhos estão fazendo.",
    en: "Shaders run the same function for every pixel, in parallel, with no idea what their neighbors are doing.",
  },
  {
    pt: "O Mestre Karin vive no topo da torre há séculos. Seu código legado talvez também.",
    en: "Master Korin has lived at the top of the tower for centuries. Your legacy code might have too.",
  },
];

/** Frases do easter egg (código Konami). Iguais em todo idioma. */
export const KONAMI_LINES = ["KA...", "ME...", "HA...", "ME...", "HAAAAAA!!!"];
