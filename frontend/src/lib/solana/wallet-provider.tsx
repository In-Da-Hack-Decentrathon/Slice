"use client";

import { type ReactNode } from "react";
import {
  ConnectionProvider,
  WalletProvider as SolanaWalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import type { Adapter } from "@solana/wallet-adapter-base";
import { SOLANA_RPC_URL } from "@/shared/constants";

import "@solana/wallet-adapter-react-ui/styles.css";

// Wallet Standard auto-detects installed wallets (Phantom, Solflare, etc.)
// Passing an empty array lets the adapter discover them automatically.
const WALLETS: Adapter[] = [];

export function WalletProvider({ children }: { children: ReactNode }) {
  return (
    <ConnectionProvider endpoint={SOLANA_RPC_URL}>
      <SolanaWalletProvider wallets={WALLETS}>
        <WalletModalProvider>{children}</WalletModalProvider>
      </SolanaWalletProvider>
    </ConnectionProvider>
  );
}
