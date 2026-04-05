#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo "Building all programs with Anchor..."
cd "$PROJECT_ROOT"

anchor build

echo ""
echo "Build complete. Programs:"
ls -lh target/deploy/*.so 2>/dev/null || echo "No .so files found"
echo ""
echo "IDL files:"
ls -lh target/idl/*.json 2>/dev/null || echo "No IDL files found"
