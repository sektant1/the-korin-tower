-- Antes do Registro de Andares o andar era a dificuldade (1..8). Desafios criados pela web
-- (sourceDir null) não passam pelo seed: recebem aqui o andar que já tinham.
UPDATE "Challenge" SET "floor" = LEAST(GREATEST("difficulty", 1), 8) WHERE "sourceDir" IS NULL;
