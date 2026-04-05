"use client";

import { useCallback, useEffect, useState } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import type { PublicKey } from "@solana/web3.js";

const REFRESH_INTERVAL = 30_000; // 30 seconds

interface UseBalanceReturn {
  /** Balance in SOL (null if not loaded yet or no key) */
  balance: number | null;
  /** Lamports value */
  lamports: number | null;
  isLoading: boolean;
  refresh: () => void;
}

/**
 * Hook to fetch SOL balance for a public key via the Solana RPC connection.
 * Auto-refreshes every 30 seconds.
 */
export function useBalance(publicKey: PublicKey | null): UseBalanceReturn {
  const { connection } = useConnection();
  const [lamports, setLamports] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchBalance = useCallback(async () => {
    if (!publicKey) {
      setLamports(null);
      return;
    }
    setIsLoading(true);
    try {
      const bal = await connection.getBalance(publicKey);
      setLamports(bal);
    } catch {
      setLamports(null);
    } finally {
      setIsLoading(false);
    }
  }, [publicKey, connection]);

  useEffect(() => {
    void fetchBalance();
    const interval = setInterval(() => void fetchBalance(), REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchBalance]);

  const balance = lamports !== null ? lamports / 1e9 : null;

  return { balance, lamports, isLoading, refresh: fetchBalance };
}
