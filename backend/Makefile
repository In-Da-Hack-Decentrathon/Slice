# Decentraphon backend — pre-dev platform (bun + drizzle) + Anchor / Kratos-bff tooling.

.DEFAULT_GOAL := help

.PHONY: help install build dev start mcp db-up db-down db-generate db-migrate db-seed db-setup cli-keys
.PHONY: typecheck test-unit test verify-git-remote anchor-build anchor-test anchor-keys-sync deploy deploy-devnet clean

help:
	@echo "Decentraphon backend"
	@echo ""
	@echo "  Platform (pre-dev):"
	@echo "    make install       bun install"
	@echo "    make build         bun run build (bundle to dist/)"
	@echo "    make dev           bun run dev (watch)"
	@echo "    make start         bun run start"
	@echo "    make mcp           MCP stdio server"
	@echo "    make db-up         docker compose up -d postgres"
	@echo "    make db-down       docker compose down"
	@echo "    make db-generate   drizzle-kit generate"
	@echo "    make db-migrate    run migrations"
	@echo "    make db-seed       seed database"
	@echo "    make db-setup      migrate + seed"
	@echo "    make cli-keys      API keys CLI"
	@echo ""
	@echo "  Kratos / Anchor / CI:"
	@echo "    make typecheck     tsc --noEmit"
	@echo "    make test-unit     tsx kratos + notary unit tests"
	@echo "    make test          npm test (typecheck + tsx unit tests + bun domain tests via npx)"
	@echo "    make verify-git-remote   GIT_TERMINAL_PROMPT=0 git ls-remote origin HEAD"
	@echo "    make anchor-build  anchor build"
	@echo "    make anchor-test   anchor test"
	@echo "    make deploy-devnet anchor deploy --provider.cluster devnet"

install:
	bun install

build:
	bun run build

dev:
	bun run dev

start:
	bun run start

mcp:
	bun run mcp

db-up:
	docker compose up -d postgres

db-down:
	docker compose down

db-generate:
	bun run db:generate

db-migrate:
	bun run db:migrate

db-seed:
	bun run db:seed

db-setup:
	bun run db:setup

cli-keys:
	bun run cli:keys

typecheck:
	bun run typecheck

test-unit:
	npm run test:unit

test:
	npm run test

verify-git-remote:
	GIT_TERMINAL_PROMPT=0 git ls-remote origin HEAD

anchor-build:
	anchor build

anchor-test:
	bun run anchor:test

anchor-keys-sync:
	anchor keys sync

deploy: deploy-devnet

deploy-devnet:
	anchor deploy --provider.cluster devnet

clean:
	rm -rf target/deploy target/debug target/release target/sbf-solana-solana .anchor/test-ledger 2>/dev/null || true
