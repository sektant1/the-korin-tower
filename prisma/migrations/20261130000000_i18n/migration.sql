-- i18n: traduções do conteúdo. O português continua nas colunas originais.

-- Categorias e trilhas: { "en": { ... } }
ALTER TABLE "Category" ADD COLUMN "translations" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "Track" ADD COLUMN "translations" JSONB NOT NULL DEFAULT '{}';

-- Desafios: uma linha por idioma (as listas leem só o título, sem carregar o enunciado).
CREATE TABLE "ChallengeTranslation" (
    "challengeId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "statement" TEXT NOT NULL,
    "notes" TEXT,
    "hints" JSONB NOT NULL,

    CONSTRAINT "ChallengeTranslation_pkey" PRIMARY KEY ("challengeId","locale")
);

ALTER TABLE "ChallengeTranslation" ADD CONSTRAINT "ChallengeTranslation_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "Challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;
