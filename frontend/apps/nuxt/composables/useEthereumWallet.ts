import { getAddress, type Address, type Chain } from "viem";
import { mainnet, sepolia } from "viem/chains";
import { walletUxCopy } from "~/utils/walletUxCopy";

export const WALLET_SUPPORTED_CHAINS: readonly Chain[] = [mainnet, sepolia];

const SUPPORTED_IDS = new Set(
  WALLET_SUPPORTED_CHAINS.map((c) => c.id) as number[],
);

type WalletStatus =
  | "disconnected"
  | "connecting"
  | "wrong_network"
  | "connected";

interface EIP1193Provider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
  on?(event: string, handler: (...args: unknown[]) => void): void;
  removeListener?(event: string, handler: (...args: unknown[]) => void): void;
}

function browserProvider(): EIP1193Provider | undefined {
  if (import.meta.server) return undefined;
  const w = window as Window & { ethereum?: EIP1193Provider };
  return w.ethereum;
}

function parseChainId(raw: unknown): number | null {
  if (typeof raw === "string") return Number.parseInt(raw, 16);
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  return null;
}

function looksLikeRpcOrTimeout(err: unknown): boolean {
  const e = err as { code?: number; message?: string };
  if (e?.code === -32603) return true;
  const m = (e?.message ?? "").toLowerCase();
  return (
    m.includes("timeout") ||
    m.includes("failed to fetch") ||
    m.includes("network error") ||
    m.includes("econnrefused") ||
    m.includes("rate limit")
  );
}

function mapConnectFailure(err: unknown): string {
  const e = err as { code?: number };
  if (e?.code === 4001) return walletUxCopy.connectionCancelled;
  if (looksLikeRpcOrTimeout(err)) return walletUxCopy.rpcOrTimeout;
  return walletUxCopy.genericFailure;
}

function mapSwitchFailure(err: unknown): string {
  const e = err as { code?: number };
  if (e?.code === 4001) return walletUxCopy.switchCancelled;
  if (looksLikeRpcOrTimeout(err)) return walletUxCopy.rpcOrTimeout;
  return walletUxCopy.switchFailed;
}

let listenersAttached = false;
/** One silent `eth_accounts` hydration per client app load (avoids duplicate calls from multiple components). */
let clientSessionHydrated = false;

export function useEthereumWallet() {
  const address = useState<Address | null>("ethwallet.address", () => null);
  const chainId = useState<number | null>("ethwallet.chainId", () => null);
  const userError = useState<string | null>("ethwallet.userError", () => null);
  const connecting = useState("ethwallet.connecting", () => false);

  const isSupportedChain = computed(
    () => chainId.value != null && SUPPORTED_IDS.has(chainId.value),
  );

  const status = computed<WalletStatus>(() => {
    if (connecting.value) return "connecting";
    if (!address.value) return "disconnected";
    if (!isSupportedChain.value) return "wrong_network";
    return "connected";
  });

  const shortAddress = computed(() => {
    const a = address.value;
    if (!a) return "";
    return `${a.slice(0, 6)}…${a.slice(-4)}`;
  });

  function attachListeners(ethereum: EIP1193Provider) {
    if (listenersAttached) return;
    ethereum.on?.("accountsChanged", (accs: unknown) => {
      const list = accs as string[] | undefined;
      const hadAddress = address.value != null;
      if (list?.length && list[0]) {
        try {
          address.value = getAddress(list[0] as Address);
          userError.value = null;
        } catch {
          address.value = null;
        }
      } else {
        if (hadAddress) {
          userError.value = walletUxCopy.sessionDisconnected;
        }
        address.value = null;
      }
    });
    ethereum.on?.("chainChanged", (hex: unknown) => {
      const id = parseChainId(hex);
      chainId.value = id;
    });
    listenersAttached = true;
  }

  async function syncFromProvider(ethereum: EIP1193Provider) {
    const accounts = (await ethereum.request({
      method: "eth_accounts",
    })) as string[] | undefined;
    const rawChain = await ethereum.request({ method: "eth_chainId" });
    chainId.value = parseChainId(rawChain);
    const first = accounts?.[0];
    if (first) {
      try {
        address.value = getAddress(first as Address);
      } catch {
        address.value = null;
      }
    } else {
      address.value = null;
    }
  }

  async function connect() {
    const ethereum = browserProvider();
    if (!ethereum) {
      userError.value = walletUxCopy.walletMissing;
      return;
    }
    connecting.value = true;
    userError.value = null;
    try {
      await ethereum.request({ method: "eth_requestAccounts" });
      await syncFromProvider(ethereum);
      attachListeners(ethereum);
    } catch (e: unknown) {
      userError.value = mapConnectFailure(e);
    } finally {
      connecting.value = false;
    }
  }

  function disconnect() {
    address.value = null;
    chainId.value = null;
    userError.value = null;
  }

  async function reconnectFromSession() {
    if (import.meta.server || clientSessionHydrated) return;
    const ethereum = browserProvider();
    if (!ethereum) return;
    clientSessionHydrated = true;
    try {
      await syncFromProvider(ethereum);
      if (address.value) attachListeners(ethereum);
    } catch {
      /* silent — no session */
    }
  }

  function chainById(id: number): Chain | undefined {
    return WALLET_SUPPORTED_CHAINS.find((c) => c.id === id);
  }

  async function switchToChain(target: Chain) {
    const ethereum = browserProvider();
    if (!ethereum) {
      userError.value = walletUxCopy.switchNoWallet;
      return;
    }
    const chainIdHex = `0x${target.id.toString(16)}` as `0x${string}`;
    userError.value = null;
    try {
      await ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: chainIdHex }],
      });
      await syncFromProvider(ethereum);
    } catch (e: unknown) {
      const err = e as { code?: number; message?: string };
      if (err?.code === 4902) {
        try {
          await ethereum.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: chainIdHex,
                chainName: target.name,
                nativeCurrency: target.nativeCurrency,
                rpcUrls: [...target.rpcUrls.default.http],
                blockExplorerUrls: target.blockExplorers?.default?.url
                  ? [target.blockExplorers.default.url]
                  : [],
              },
            ],
          });
          await syncFromProvider(ethereum);
        } catch {
          userError.value = walletUxCopy.addNetworkFailed;
        }
      } else if (err?.code === 4001) {
        userError.value = walletUxCopy.switchCancelled;
      } else {
        userError.value = mapSwitchFailure(e);
      }
    }
  }

  onMounted(() => {
    reconnectFromSession();
  });

  return {
    address,
    chainId,
    userError,
    connecting,
    status,
    shortAddress,
    isSupportedChain,
    WALLET_SUPPORTED_CHAINS,
    connect,
    disconnect,
    reconnectFromSession,
    switchToChain,
    chainById,
  };
}
