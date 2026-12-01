// Importa /challenges para o banco. Idempotente: pode rodar quantas vezes quiser.
//   npm run seed            -> cria/atualiza
//   npm run seed -- --prune -> também apaga desafios que sumiram de /challenges
import "dotenv/config";
import { loadAll } from "@/lib/challenge-loader";
import { loadEditorial } from "@/lib/editorial-load";
import { loadLibrary } from "@/lib/biblioteca/load";
import { prisma } from "@/lib/db";

async function main() {
  const prune = process.argv.includes("--prune");
  const { andares, categories, challenges, tracks, errors } = await loadAll(process.cwd());
  await loadEditorial(process.cwd());
  await loadLibrary();
  if (errors.length) {
    console.error("❌ Erros em /challenges:\n" + errors.map((e) => "  - " + e).join("\n"));
    process.exit(1);
  }

  for (const c of categories) {
    await prisma.category.upsert({ where: { id: c.id }, create: c, update: c });
  }

  for (const c of challenges) {
    const { tests, category, translations, ...rest } = c;
    const data = { ...rest, categoryId: category };
    const langs = Object.entries(translations).flatMap(([locale, t]) => (t ? [{ locale, ...t }] : []));
    await prisma.$transaction(async (tx) => {
      const saved = await tx.challenge.upsert({ where: { slug: c.slug }, create: data, update: data });
      await tx.testCase.deleteMany({ where: { challengeId: saved.id } });
      await tx.testCase.createMany({ data: tests.map((t) => ({ ...t, challengeId: saved.id })) });
      // Traduções espelham os arquivos: README.en.md removido = tradução removida.
      await tx.challengeTranslation.deleteMany({ where: { challengeId: saved.id } });
      await tx.challengeTranslation.createMany({
        data: langs.map((t) => ({
          challengeId: saved.id,
          locale: t.locale,
          title: t.title ?? c.title,
          statement: t.statement ?? c.statement,
          notes: t.notes ?? null,
          hints: t.hints ?? c.hints,
        })),
      });
    });
    const tr = langs.length ? ` [${langs.map((t) => t.locale).join(", ")}]` : "";
    console.log(`✔ ${c.slug} (${tests.filter((t) => !t.hidden).length} públicos, ${tests.filter((t) => t.hidden).length} ocultos)${tr}`);
  }

  // Desafios criados pela web não passam pelo loader: se um andar saiu do Registro, avisa quem ficou fora.
  const semAndar = await prisma.challenge.findMany({ where: { floor: { gt: andares.length } }, select: { slug: true, floor: true } });
  if (semAndar.length) {
    console.error(`❌ desafios em andares que não existem mais (a torre tem ${andares.length}): ${semAndar.map((c) => `${c.slug} (andar ${c.floor})`).join(", ")}`);
    process.exit(1);
  }

  // Trilhas espelham conteudo/trilhas: as removidas somem do banco.
  for (const t of tracks) await prisma.track.upsert({ where: { id: t.id }, create: t, update: t });
  await prisma.track.deleteMany({ where: { id: { notIn: tracks.map((t) => t.id) } } });

  // Só desafios vindos do disco (sourceDir != null) são candidatos a remoção.
  const orphans = await prisma.challenge.findMany({
    where: { sourceDir: { not: null }, slug: { notIn: challenges.map((c) => c.slug) } },
    select: { slug: true },
  });
  if (orphans.length) {
    if (prune) {
      await prisma.challenge.deleteMany({ where: { slug: { in: orphans.map((o) => o.slug) } } });
      console.log(`🗑  removidos: ${orphans.map((o) => o.slug).join(", ")}`);
    } else {
      console.warn(`⚠ no banco mas não em /challenges: ${orphans.map((o) => o.slug).join(", ")} (use --prune para remover)`);
    }
  }
  // Categorias que saíram de conteudo/categorias: com --prune somem, se ficaram vazias
  // (um desafio criado no painel admin segura a categoria dele).
  const goneCats = await prisma.category.findMany({
    where: { id: { notIn: categories.map((c) => c.id) } },
    select: { id: true, _count: { select: { challenges: true } } },
  });
  if (goneCats.length) {
    const empty = goneCats.filter((c) => c._count.challenges === 0).map((c) => c.id);
    if (prune && empty.length) {
      await prisma.category.deleteMany({ where: { id: { in: empty } } });
      console.log(`🗑  categorias removidas: ${empty.join(", ")}`);
    } else if (!prune) {
      console.warn(`⚠ categorias no banco mas não em conteudo/categorias: ${goneCats.map((c) => c.id).join(", ")} (use --prune para remover as vazias)`);
    }
  }
  console.log(`\n${challenges.length} desafio(s), ${categories.length} categoria(s), ${tracks.length} trilha(s) importados.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
