#!/usr/bin/env bash
# Load .env and configure solana CLI accordingly
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

ENV_FILE="$PROJECT_ROOT/.env"
if [ ! -f "$ENV_FILE" ]; then
    echo "ERROR: .env not found. Copy .env.example -> .env and configure it."
    exit 1
fi

set -a
source "$ENV_FILE"
set +a

# Resolve RPC URL from cluster name
case "${SOLANA_CLUSTER:-devnet}" in
    devnet)
        RPC_URL="${SOLANA_RPC_URL_DEVNET:-https://api.devnet.solana.com}"
        ;;
    mainnet-beta|mainnet)
        RPC_URL="${SOLANA_RPC_URL_MAINNET:-https://api.mainnet-beta.solana.com}"
        ;;
    testnet)
        RPC_URL="https://api.testnet.solana.com"
        ;;
    localnet|localhost)
        RPC_URL="http://localhost:8899"
        ;;
    *)
        RPC_URL="${SOLANA_CLUSTER}"
        ;;
esac

KEYPAIR="${SOLANA_KEYPAIR_PATH:-$HOME/.config/solana/id.json}"

export RPC_URL KEYPAIR SOLANA_CLUSTER

echo "--- Solana Environment ---"
echo "Cluster:  $SOLANA_CLUSTER"
echo "RPC URL:  $RPC_URL"
echo "Keypair:  $KEYPAIR"
echo "--------------------------"
