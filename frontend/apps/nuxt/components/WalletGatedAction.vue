<script setup lang="ts">
import { walletUxCopy } from "~/utils/walletUxCopy";

const { status, connect } = useEthereumWallet();

const props = withDefaults(
  defineProps<{
    label?: string;
  }>(),
  { label: "Continue with wallet" },
);

const emit = defineEmits<{
  confirmed: [];
}>();

function onPrimaryClick() {
  if (status.value === "connected") {
    emit("confirmed");
    return;
  }
  if (status.value === "disconnected") {
    void connect();
    return;
  }
  /* wrong_network or connecting: wallet bar handles network + status */
}
</script>

<template>
  <div class="gated">
    <p class="gated-title">Wallet required</p>
    <p class="gated-copy">
      Verify your address for this workspace. Use the wallet bar to connect,
      switch network, or disconnect. Non-wallet areas of the app stay available
      while you decide.
    </p>
    <button
      type="button"
      class="btn gated-btn"
      :disabled="status === 'connecting' || status === 'wrong_network'"
      :aria-busy="status === 'connecting'"
      @click="onPrimaryClick"
    >
      <template v-if="status === 'connected'">{{ label }}</template>
      <template v-else-if="status === 'connecting'">{{
        walletUxCopy.approveInWallet
      }}</template>
      <template v-else-if="status === 'wrong_network'">
        Use “{{ walletUxCopy.wrongNetworkTitle }}” in the bar above, then try
        again
      </template>
      <template v-else>Connect wallet to continue</template>
    </button>
    <p v-if="status === 'connecting'" class="gated-muted" role="status">
      {{ walletUxCopy.approveInWalletBody }}
    </p>
    <p v-else-if="status === 'connected'" class="gated-ok" role="status">
      Wallet connected — you can use onchain flows from here.
    </p>
    <p v-else-if="status === 'disconnected'" class="gated-muted" role="note">
      Not connected — this action stays unavailable until you connect.
    </p>
  </div>
</template>

<style scoped>
.gated {
  margin-top: 0.5rem;
}

.gated-title {
  margin: 0 0 0.35rem;
  font-weight: 600;
  color: #0f172a;
}

.gated-copy {
  margin: 0 0 0.75rem;
  color: #475569;
  font-size: 0.92rem;
}

.gated-btn {
  font: inherit;
  cursor: pointer;
  border-radius: 8px;
  padding: 0.55rem 1rem;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  font-size: 0.95rem;
}

.gated-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.gated-ok {
  margin: 0.65rem 0 0;
  font-size: 0.88rem;
  color: #166534;
}

.gated-muted {
  margin: 0.65rem 0 0;
  font-size: 0.88rem;
  color: #64748b;
}
</style>
