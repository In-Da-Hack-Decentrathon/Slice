import type { Chain } from "viem";

/**
 * User-facing wallet strings aligned with [STA-71#document-s2-wallet-ux](/STA/issues/STA-71#document-s2-wallet-ux).
 * Centralized for a future i18n layer (same keys as the spec §3.1 table).
 */
export const walletUxCopy = {
  connectEntry: "Connect wallet",
  connecting: "Connecting…",
  approveInWallet: "Approve in your wallet",
  approveInWalletBody:
    "Open your wallet app or extension to approve this connection.",
  connectedBadge: "Connected",
  disconnect: "Disconnect",
  wrongNetworkTitle: "Wrong network",
  wrongNetworkBody: (expectedChains: string) =>
    `This app uses ${expectedChains}. Switch in your wallet and try again.`,
  switchNetwork: "Switch network",
  switchToSepolia: "Switch to Sepolia",
  walletMissing:
    "No wallet found. Install a supported wallet or use a different browser.",
  connectionCancelled:
    "Wallet connection cancelled. You can try again when you are ready.",
  sessionDisconnected:
    "Wallet disconnected. Reconnect to continue.",
  rpcOrTimeout:
    "Couldn’t reach the network. Check your connection and try again.",
  genericFailure:
    "Something went wrong. Try again; contact support if it continues.",
  switchNoWallet:
    "No wallet found. Connect a wallet before switching networks.",
  switchCancelled: "Network switch was cancelled.",
  switchFailed:
    "Could not switch networks. Try switching inside your wallet app.",
  addNetworkFailed:
    "Could not add this network in your wallet. Add it manually in your wallet settings.",
  expectedChainsHint: (names: string) =>
    `Supported networks for this app: ${names}.`,
} as const;

export function formatChainNames(chains: readonly Pick<Chain, "name">[]): string {
  if (chains.length === 0) return "";
  if (chains.length === 1) return chains[0]!.name;
  const allButLast = chains.slice(0, -1).map((c) => c.name);
  const last = chains[chains.length - 1]!.name;
  return `${allButLast.join(", ")} or ${last}`;
}
