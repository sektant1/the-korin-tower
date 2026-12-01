# Atalhos do dia a dia. `make` sozinho lista tudo.
# Sem make (Windows): os mesmos fluxos existem como `npm run setup`, `npm run db:up` etc.

.DEFAULT_GOAL := help
.PHONY: help setup install env db-up db-down db-logs db-psql migrate generate seed invite \
        dev build start check test typecheck verify up down logs restart docker-test clean

COMPOSE := docker compose
PORT    ?= 3000

help: ## Lista os comandos
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

# ---- Primeira vez -----------------------------------------------------------

setup: install env db-up migrate seed ## Tudo do zero: dependências, .env, banco, migrações e desafios
	@printf "\nPronto. Próximos passos: make invite (convite do 1º admin) e make dev\n"

install: ## npm install (também gera o Prisma Client)
	npm install
	npx prisma generate

env: ## Cria o .env a partir do .env.example (não sobrescreve)
	@test -f .env && echo ".env já existe, mantido" || (cp .env.example .env && echo ".env criado a partir do .env.example")

# ---- Banco (PostgreSQL no Docker) -------------------------------------------

db-up: ## Sobe o PostgreSQL local e espera ficar pronto
	$(COMPOSE) up -d --wait db

db-down: ## Para o PostgreSQL (os dados ficam no volume)
	$(COMPOSE) stop db

db-logs: ## Logs do PostgreSQL
	$(COMPOSE) logs -f db

db-psql: ## Abre o psql no banco local
	$(COMPOSE) exec db psql -U korin -d korin

migrate: ## Aplica as migrações pendentes
	npx prisma migrate deploy

generate: ## Regera o Prisma Client
	npx prisma generate

seed: ## Importa /challenges, categorias e trilhas (com as traduções)
	npm run seed

invite: ## Gera o convite do primeiro admin
	npm run invite -- --admin

# ---- Desenvolvimento ---------------------------------------------------------

dev: db-up ## Sobe o banco e o Next em modo dev (PORT=3000)
	npm run dev -- -p $(PORT)

build: ## Build de produção
	npm run build

start: ## Roda o build de produção (PORT=3000)
	npx next start -p $(PORT)

check: typecheck test ## Typecheck + testes unitários

test: ## Testes unitários
	npm test

typecheck: ## TypeScript sem emitir arquivos
	npm run typecheck

verify: ## Roda as soluções de referência contra os testes (SLUG=fizzbuzz para um só)
	npm run verify -- $(SLUG)

# ---- App inteiro no Docker (como na VPS) -------------------------------------

up: ## Sobe app + banco no Docker (http://localhost:3000)
	$(COMPOSE) up -d --build

down: ## Para app + banco (os dados ficam no volume)
	$(COMPOSE) down

logs: ## Logs do app
	$(COMPOSE) logs -f app

restart: ## Reinicia o app (relê /challenges e roda o seed)
	$(COMPOSE) restart app

docker-test: ## Typecheck + testes num container
	$(COMPOSE) --profile test run --rm test

clean: ## Apaga o build (.next); não mexe no banco
	rm -rf .next
