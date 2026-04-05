<script setup lang="ts">
import { sepolia } from "viem/chains";
import { formatChainNames, walletUxCopy } from "~/utils/walletUxCopy";

const {
  address,
  chainId,
  userError,
  connecting,
  status,
  shortAddress,
  WALLET_SUPPORTED_CHAINS,
  connect,
  disconnect,
  switchToChain,
  chainById,
} = useEthereumWallet();

const chainLabel = computed(() => {
  const id = chainId.value;
  if (id == null) return "";
  const c = chainById(id);
  return c?.name ?? "";
});

const expectedChainsLabel = computed(() =>
  formatChainNames(WALLET_SUPPORTED_CHAINS),
);

const wrongNetworkBody = computed(() =>
  walletUxCopy.wrongNetworkBody(expectedChainsLabel.value),
);

const statusAnnouncement = computed(() => {
  switch (status.value) {
    case "connecting":
      return `${walletUxCopy.approveInWallet}. ${walletUxCopy.approveInWalletBody}`;
    case "wrong_network":
      return `${walletUxCopy.wrongNetworkTitle}. ${wrongNetworkBody.value}`;
    case "connected":
      return `${walletUxCopy.connectedBadge} on ${chainLabel.value || "supported network"}. Address ${shortAddress.value}.`;
    default:
      return "Wallet not connected.";
  }
});

const addressLabel = computed(() =>
  address.value ? `Connected wallet address ${address.value}` : "",
);
</script>

<template>
  <div class="wallet-bar" role="region" aria-label="Wallet connection">
    <p class="sr-only" aria-live="polite">{{ statusAnnouncement }}</p>
    <div class="wallet-row">
      <span class="wallet-label" aria-hidden="true">Wallet</span>
      <template v-if="status === 'disconnected' || status === 'connecting'">
        <button
          type="button"
          class="btn primary"
          :disabled="connecting"
          :aria-busy="connecting"
          :aria-label="
            connecting
              ? walletUxCopy.approveInWallet
              : walletUxCopy.connectEntry
          "
          @click="connect"
        >
          {{ connecting ? walletUxCopy.connecting : walletUxCopy.connectEntry }}
        </button>
      </template>
      <template v-else-if="status === 'wrong_network'">
        <span class="network-block" role="group" :aria-label="walletUxCopy.wrongNetworkTitle">
          <span class="badge warn" aria-hidden="true">{{
            walletUxCopy.wrongNetworkTitle
          }}</span>
          <span v-if="chainLabel" class="meta current-chain" aria-hidden="true">
            Current: {{ chainLabel }}
          </span>
          <span class="wrong-network-copy">{{ wrongNetworkBody }}</span>
        </span>
        <button
          type="button"
          class="btn secondary"
          :aria-label="`${walletUxCopy.switchNetwork} (${walletUxCopy.switchToSepolia})`"
          @click="switchToChain(sepolia)"
        >
          {{ walletUxCopy.switchToSepolia }}
        </button>
        <button
          type="button"
          class="btn ghost"
          :aria-label="walletUxCopy.disconnect"
          @click="disconnect"
        >
          {{ walletUxCopy.disconnect }}
        </button>
      </template>
      <template v-else>
        <span class="badge ok" aria-hidden="true">{{
          walletUxCopy.connectedBadge
        }}</span>
        <code
          class="addr"
          :title="address ?? undefined"
          :aria-label="addressLabel"
          >{{ shortAddress }}</code
        >
        <span class="meta" aria-hidden="true">{{ chainLabel }}</span>
        <button
          type="button"
          class="btn ghost"
          :aria-label="walletUxCopy.disconnect"
          @click="disconnect"
        >
          {{ walletUxCopy.disconnect }}
        </button>
      </template>
    </div>
    <p v-if="userError" class="wallet-error" role="alert">
      {{ userError }}
    </p>
    <p class="wallet-hint">
      {{ walletUxCopy.expectedChainsHint(WALLET_SUPPORTED_CHAINS.map((c) => c.name).join(" · ")) }}
    </p>
  </div>
</template>

<style scoped>
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.wallet-bar {
  border-radius: 12px;
  padding: 1rem 1.15rem;
  background: #fff;
  border: 1px solid rgb(226 232 240 / 0.95);
  box-shadow:
    0 1px 2px rgb(15 23 42 / 6%),
    0 4px 12px rgb(15 23 42 / 6%);
}

.wallet-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
}

.network-block {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0.5rem;
  max-width: 100%;
}

.wrong-network-copy {
  flex-basis: 100%;
  margin: 0;
  font-size: 0.88rem;
  color: #475569;
  line-height: 1.45;
}

.current-chain {
  font-weight: 500;
  color: #0f172a;
}

.wallet-label {
  font-weight: 600;
  color: #0f172a;
  margin-right: 0.25rem;
}

.btn {
  font: inherit;
  cursor: pointer;
  border-radius: 8px;
  padding: 0.45rem 0.85rem;
  border: 1px solid transparent;
  font-size: 0.9rem;
}

.btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.btn.primary {
  background: #0f172a;
  color: #fff;
}

.btn.secondary {
  background: #e0f2fe;
  color: #0369a1;
  border-color: #bae6fd;
}

.btn.ghost {
  background: transparent;
  color: #475569;
  border-color: rgb(203 213 225);
}

.badge {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.badge.ok {
  background: #dcfce7;
  color: #166534;
}

.badge.warn {
  background: #ffedd5;
  color: #9a3412;
}

.addr {
  font-size: 0.85rem;
  background: #f1f5f9;
  padding: 0.2rem 0.45rem;
  border-radius: 6px;
  color: #0f172a;
}

.meta {
  font-size: 0.85rem;
  color: #64748b;
}

.wallet-error {
  margin: 0.75rem 0 0;
  padding: 0.55rem 0.65rem;
  border-radius: 8px;
  background: #fef2f2;
  color: #991b1b;
  font-size: 0.9rem;
}

.wallet-hint {
  margin: 0.65rem 0 0;
  font-size: 0.8rem;
  color: #64748b;
}
</style>
