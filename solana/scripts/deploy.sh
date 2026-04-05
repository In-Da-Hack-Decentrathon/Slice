#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/env.sh"

DEPLOY_DIR="$PROJECT_ROOT/target/deploy"

if [ ! -d "$DEPLOY_DIR" ] || [ -z "$(ls -A "$DEPLOY_DIR"/*.so 2>/dev/null)" ]; then
    echo "ERROR: No programs built. Run 'anchor build' first."
    exit 1
fi

if [ "$SOLANA_CLUSTER" = "mainnet-beta" ] || [ "$SOLANA_CLUSTER" = "mainnet" ]; then
    echo "WARNING: You are deploying to MAINNET!"
    read -p "Continue? (yes/no): " confirm
    if [ "$confirm" != "yes" ]; then
        echo "Aborted."
        exit 0
    fi
fi

echo "Deploying all programs to $SOLANA_CLUSTER..."
echo ""

cd "$PROJECT_ROOT"
anchor deploy --provider.cluster "$SOLANA_CLUSTER"

echo ""
echo "Deploy complete. Program IDs are in Anchor.toml under [programs.$SOLANA_CLUSTER]"
echo "View on Solana Explorer: https://explorer.solana.com/?cluster=$SOLANA_CLUSTER"
