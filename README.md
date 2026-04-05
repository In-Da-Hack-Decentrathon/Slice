# Decentraphon

**Team In Da Hack** for **National Solana Hackathon by Decentrathon**

---

## What is Decentraphon?

Decentraphon is a full-cycle **Real World Asset (RWA)** tokenization platform built on Solana, focused on bringing real estate on-chain.

The platform solves a fundamental problem: real estate is the largest asset class in the world (~$300T globally), yet it remains illiquid, hard to fractionalize, and expensive to transact. Decentraphon bridges traditional real estate with DeFi by providing the entire infrastructure needed to tokenize, verify, appraise, fractionalize, and trade real estate assets on-chain — with full legal compliance.

## How It Works

1. **Asset Registration** — property owners register real estate assets on-chain with metadata and documentation stored via Irys (permanent storage)
2. **Verification** — independent verifiers review asset documentation and confirm authenticity
3. **KYC & Compliance** — all participants pass KYC checks and compliance gates before transacting
4. **Appraisal** — certified appraisers conduct blind commit-reveal valuation rounds to determine fair market value without collusion
5. **Tokenization** — verified assets are locked into Token-2022 fractional NFT vaults, creating tradeable shares
6. **Funding & Auctions** — funding campaigns allow investors to collectively acquire properties; buyout auctions enable exit liquidity
7. **Secondary Market** — fractional shares trade on a hybrid orderbook with on-chain settlement
8. **Legal Layer** — notary voting rounds and lawyer-managed legal tasks ensure every on-chain transaction has a corresponding legal binding

## Key Features

- **End-to-end RWA pipeline** — from property registration to secondary market trading, fully on-chain
- **Blind commit-reveal appraisals** — tamper-proof valuation with no front-running
- **Fractional ownership** — Token-2022 vaults split any property into tradeable shares
- **On-chain compliance** — KYC attestations, role-based access, and compliance gates enforced at the program level
- **Multi-role governance** — verifiers, appraisers, lawyers, notaries each have distinct on-chain responsibilities
- **Legal-binding integration** — notary rounds and legal task workflows connect on-chain state to real-world legal documents
- **Localization** — full i18n support (English, Russian, Kazakh)

## Architecture

| Component | Stack | Description |
|-----------|-------|-------------|
| **backend** | Bun, Elysia, TypeScript, PostgreSQL, Drizzle ORM | REST API with domain-driven architecture |
| **frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS v4, shadcn/ui | Web app with role-based UI and i18n (en/ru/kk) |
| **solana** | Rust, Anchor | 11 on-chain programs covering the full RWA lifecycle |

### Solana Programs

| Program | Purpose |
|---------|---------|
| `identity` | User registration, KYC attestations, role management, reputation |
| `asset_registry` | Asset minting, metadata, status lifecycle |
| `validation` | Independent asset verification |
| `agreement` | Deal creation, acceptance, execution |
| `execution` | Forced transfers, expiry resolution |
| `appraisal` | Blind commit-reveal valuation rounds |
| `vault` | Token-2022 fractional NFT vaults |
| `auction` | Funding campaigns, buyout auctions, investor deposits |
| `compliance` | Notary voting, legal tasks, fee configuration |
| `market` | Secondary market settlement |
| `router` | Diamond Pattern proxy for upgradability |

## Quick Start

### Backend

```bash
cd backend
cp .env.example .env
docker-compose up -d   # PostgreSQL, Kratos, Mailslurper
bun install
bun run dev
```

### Frontend

```bash
cd frontend
cp .env.example .env
bun install
bun run dev
```

### Solana Programs

```bash
cd solana
cp .env.example .env
make build
make test
make deploy
```

## Team

**In Da Hack** — National Solana Hackathon by Decentrathon
