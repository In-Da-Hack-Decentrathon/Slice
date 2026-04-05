.PHONY: help setup build test clean deploy deploy-dev deploy-mainnet keys airdrop logs glossary

help: ## Show this help
	@echo "RWA Diamond — Solana Smart Contracts"
	@echo ""
	@echo "Usage: make [target]"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'
	@echo ""
	@echo "Deployment:"
	@printf "  \033[33mDevnet:\033[0m   make deploy-dev\n"
	@printf "  \033[31mMainnet:\033[0m  make deploy-mainnet\n"
	@echo ""
	@echo "Quick start:"
	@echo "  make setup && make keys && make airdrop && make build && make deploy-dev"
	@echo ""
	@echo "Run 'make glossary' to see blockchain terminology"

setup: ## Create .env from template
	@cp -n .env.example .env 2>/dev/null || true
	@echo ".env ready — edit SOLANA_CLUSTER to switch networks"

keys: ## Generate Solana keypair (if not exists)
	@test -f ~/.config/solana/id.json && echo "Keypair already exists" || solana-keygen new

airdrop: ## Get 2 SOL on devnet (free, run multiple times if needed)
	solana airdrop 2 --url devnet
	@echo "Run 'make airdrop' again if you need more SOL (max 2 per request)"

build: ## Build all 6 programs with Anchor
	anchor build

test: ## Run unit tests
	cargo test

deploy-dev: ## Build & deploy programs to DEVNET (interactive)
	@echo "Select program to deploy (devnet):"
	@echo "  1) identity"
	@echo "  2) asset-registry"
	@echo "  3) validation"
	@echo "  4) agreement"
	@echo "  5) execution"
	@echo "  6) router"
	@echo "  7) all"
	@echo ""
	@read -p "Enter choice [1-7]: " choice; \
	case $$choice in \
		1) prog=identity ;; \
		2) prog=asset-registry ;; \
		3) prog=validation ;; \
		4) prog=agreement ;; \
		5) prog=execution ;; \
		6) prog=router ;; \
		7) prog=all ;; \
		*) echo "Invalid choice"; exit 1 ;; \
	esac; \
	if [ "$$prog" = "all" ]; then \
		echo "Building all programs..."; \
		anchor build && \
		echo "Deploying all programs to devnet..." && \
		anchor deploy --provider.cluster devnet; \
	else \
		echo "Building $$prog..."; \
		anchor build -p $$prog && \
		echo "Deploying $$prog to devnet..." && \
		anchor deploy --provider.cluster devnet -p $$prog; \
	fi
	@echo ""
	@echo "Deployed to devnet. View programs:"
	@echo "  https://explorer.solana.com/?cluster=devnet"

deploy-mainnet: build ## Build & deploy all programs to MAINNET (requires real SOL)
	@echo "WARNING: Deploying to MAINNET. This costs real SOL."
	@read -p "Continue? (yes/no): " confirm && [ "$$confirm" = "yes" ] || (echo "Aborted." && exit 1)
	anchor deploy --provider.cluster mainnet-beta
	@echo ""
	@echo "Deployed to mainnet. View programs:"
	@echo "  https://explorer.solana.com/"

deploy: ## Deploy using .env cluster setting
	@bash scripts/deploy.sh

logs: ## Stream Solana program logs (devnet)
	solana logs --url devnet

clean: ## Remove build artifacts
	cargo clean

glossary: ## Glossary of blockchain & Solana terms
	@echo ""
	@echo "=== Blockchain & Solana Glossary ==="
	@echo ""
	@printf "  \033[1mDevnet\033[0m        Test network with free SOL. Used for development and testing.\n"
	@printf "                No real money. Get free SOL with: solana airdrop 5 --url devnet\n"
	@printf "                Explorer: https://explorer.solana.com/?cluster=devnet\n"
	@echo ""
	@printf "  \033[1mTestnet\033[0m       Secondary test network. Less stable than devnet,\n"
	@printf "                used for validator testing. Rarely needed for app development.\n"
	@echo ""
	@printf "  \033[1mMainnet\033[0m       Production network with real SOL (real money).\n"
	@printf "                Deploy here only when ready for production.\n"
	@printf "                Explorer: https://explorer.solana.com/\n"
	@echo ""
	@printf "  \033[1mAirdrop\033[0m       Free SOL tokens sent to your wallet on devnet/testnet.\n"
	@printf "                Used to pay for transaction fees and program deployment.\n"
	@printf "                Command: solana airdrop 5 --url devnet\n"
	@echo ""
	@printf "  \033[1mSOL\033[0m           Native cryptocurrency of Solana. Pays for transactions\n"
	@printf "                and program storage (rent). 1 SOL = 1,000,000,000 lamports.\n"
	@echo ""
	@printf "  \033[1mLamport\033[0m       Smallest unit of SOL (like cents to dollars).\n"
	@printf "                1 SOL = 10^9 lamports. Named after Leslie Lamport.\n"
	@echo ""
	@printf "  \033[1mKeypair\033[0m       A pair of public key (address) + private key (secret).\n"
	@printf "                Stored in ~/.config/solana/id.json. Never share private key.\n"
	@printf "                Generate: solana-keygen new\n"
	@echo ""
	@printf "  \033[1mProgram\033[0m       Solana's term for smart contract. Compiled to BPF bytecode.\n"
	@printf "                Programs are stateless — all data lives in accounts.\n"
	@echo ""
	@printf "  \033[1mAccount\033[0m       On-chain data storage. Every piece of state is an account.\n"
	@printf "                Accounts are owned by programs and hold serialized data.\n"
	@echo ""
	@printf "  \033[1mPDA\033[0m           Program Derived Address. A deterministic account address\n"
	@printf "                generated from seeds (e.g. [\"user\", wallet]). No private key exists.\n"
	@printf "                Only the owning program can sign for it.\n"
	@echo ""
	@printf "  \033[1mCPI\033[0m           Cross-Program Invocation. One program calling another.\n"
	@printf "                How our Diamond facets communicate with each other.\n"
	@echo ""
	@printf "  \033[1mAnchor\033[0m        Framework for Solana programs (like Rails for web).\n"
	@printf "                Provides macros, account validation, IDL generation.\n"
	@echo ""
	@printf "  \033[1mIDL\033[0m           Interface Definition Language. JSON file describing program\n"
	@printf "                instructions, accounts, and types. Used by frontend/backend.\n"
	@printf "                Generated by: anchor build (in target/idl/)\n"
	@echo ""
	@printf "  \033[1mBorsh\033[0m         Binary serialization format used by Solana programs.\n"
	@printf "                Deterministic byte layout for on-chain data.\n"
	@echo ""
	@printf "  \033[1mRent\033[0m          SOL deposit required to keep accounts alive on-chain.\n"
	@printf "                Accounts must be rent-exempt (hold minimum SOL balance).\n"
	@echo ""
	@printf "  \033[1mEscrow\033[0m        Smart contract acting as a trusted middleman.\n"
	@printf "                Holds assets until conditions are met, then executes swap.\n"
	@echo ""
	@printf "  \033[1mAtomic Swap\033[0m   All-or-nothing exchange. Either both sides transfer\n"
	@printf "                or nothing happens. No partial state possible.\n"
	@echo ""
	@printf "  \033[1mRPC\033[0m           Remote Procedure Call. API to communicate with Solana nodes.\n"
	@printf "                Default devnet: https://api.devnet.solana.com\n"
	@echo ""
	@printf "  \033[1mExplorer\033[0m      Web UI to inspect transactions, accounts, and programs.\n"
	@printf "                https://explorer.solana.com/\n"
	@echo ""
