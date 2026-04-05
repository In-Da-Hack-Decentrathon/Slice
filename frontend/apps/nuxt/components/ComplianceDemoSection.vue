<script setup lang="ts">
import {
  type ComplianceGateId,
  readAck,
  useComplianceConfig,
  writeAck,
} from "~/composables/useComplianceConfig";

const { config, loadError, pending, load } = useComplianceConfig();

const simulateIneligible = ref<Record<ComplianceGateId, boolean>>({
  mint: false,
  transfer: false,
  subscribe: false,
});

const modalOpen = ref(false);
const modalGate = ref<ComplianceGateId | null>(null);
const modalMode = ref<"disclosure" | "blocked">("disclosure");
const lastOutcome = ref<string | null>(null);

onMounted(() => {
  void load();
});

const activeGateConfig = computed(() => {
  const id = modalGate.value;
  if (!id || !config.value) return null;
  return config.value.gates[id];
});

function openGate(gateId: ComplianceGateId) {
  lastOutcome.value = null;
  modalGate.value = gateId;
  if (!config.value) return;
  const version = config.value.version;
  const ineligible = simulateIneligible.value[gateId];
  if (ineligible) {
    modalMode.value = "blocked";
    modalOpen.value = true;
    return;
  }
  if (readAck(gateId, version)) {
    lastOutcome.value = `“${config.value.gates[gateId].label}” — already acknowledged this session; action would proceed (MVP stub).`;
    return;
  }
  modalMode.value = "disclosure";
  modalOpen.value = true;
}

function closeModal() {
  modalOpen.value = false;
  modalGate.value = null;
}

function acknowledgeDisclosure() {
  const id = modalGate.value;
  if (!id || !config.value) return;
  writeAck(id, config.value.version);
  lastOutcome.value = `“${config.value.gates[id].label}” — disclosure acknowledged; next step would run (not wired in MVP shell).`;
  closeModal();
}

function leaveDisclosure() {
  lastOutcome.value = "You left without acknowledging — no action taken.";
  closeModal();
}

const gateOrder: ComplianceGateId[] = ["mint", "transfer", "subscribe"];
</script>

<template>
  <section class="card compliance">
    <h2>Story 4 — Compliance surfacing (STA-55)</h2>
    <p class="card-lede">
      Disclosures load from
      <code>public/compliance/config.json</code>
      at runtime so copy can change without a TypeScript rebuild (replace the file
      on deploy). Eligibility uses a stub checkbox to demonstrate blocking copy.
    </p>

    <p v-if="pending" class="status">Loading compliance configuration…</p>
    <p v-else-if="loadError" class="status status-error" role="alert">
      {{ loadError }}
    </p>

    <template v-else-if="config">
      <p class="hint">
        Gated actions: open the disclosure modal, acknowledge, or leave. Use the
        toggles to simulate ineligibility — the action stays blocked with a plain
        explanation.
      </p>

      <ul class="inelig-list">
        <li v-for="gid in gateOrder" :key="gid">
          <label class="toggle">
            <input
              v-model="simulateIneligible[gid]"
              type="checkbox"
            />
            <span>Simulate ineligible: {{ config.gates[gid].label }}</span>
          </label>
        </li>
      </ul>

      <div class="actions">
        <button
          v-for="gid in gateOrder"
          :key="gid"
          type="button"
          class="gate-btn"
          @click="openGate(gid)"
        >
          {{ config.gates[gid].label }}
        </button>
      </div>

      <p v-if="lastOutcome" class="outcome" role="status">{{ lastOutcome }}</p>
    </template>

    <Teleport to="body">
      <div
        v-if="modalOpen && activeGateConfig"
        class="overlay"
        role="presentation"
        @click.self="modalMode === 'disclosure' ? leaveDisclosure() : closeModal()"
      >
        <div
          class="dialog"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="'compliance-title'"
        >
          <template v-if="modalMode === 'blocked'">
            <h3 id="compliance-title" class="dialog-title">Action not available</h3>
            <p class="dialog-body blocked">
              {{ activeGateConfig.ineligibilityMessage }}
            </p>
            <div class="dialog-actions">
              <button type="button" class="btn primary" @click="closeModal">
                Close
              </button>
            </div>
          </template>
          <template v-else>
            <h3 id="compliance-title" class="dialog-title">
              {{ activeGateConfig.disclosure.title }}
            </h3>
            <p
              v-for="(para, i) in activeGateConfig.disclosure.body.split('\n\n')"
              :key="i"
              class="dialog-body"
            >
              {{ para }}
            </p>
            <div class="dialog-actions">
              <button type="button" class="btn ghost" @click="leaveDisclosure">
                Leave
              </button>
              <button type="button" class="btn primary" @click="acknowledgeDisclosure">
                I understand — continue
              </button>
            </div>
          </template>
        </div>
      </div>
    </Teleport>
  </section>
</template>

<style scoped>
.compliance .hint {
  margin: 0 0 0.75rem;
  color: #334155;
  font-size: 0.95rem;
}

.status {
  margin: 0;
  color: #475569;
  font-size: 0.95rem;
}

.status-error {
  color: #b91c1c;
}

.inelig-list {
  list-style: none;
  padding: 0;
  margin: 0 0 1rem;
}

.inelig-list li {
  margin-bottom: 0.35rem;
}

.toggle {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  font-size: 0.9rem;
  color: #334155;
  cursor: pointer;
}

.toggle input {
  margin-top: 0.2rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.gate-btn {
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  padding: 0.45rem 0.85rem;
  border-radius: 8px;
  border: 1px solid rgb(148 163 184);
  background: #f8fafc;
  color: #0f172a;
  cursor: pointer;
}

.gate-btn:hover {
  background: #e2e8f0;
}

.outcome {
  margin: 1rem 0 0;
  padding: 0.65rem 0.75rem;
  border-radius: 8px;
  background: #ecfeff;
  border: 1px solid #a5f3fc;
  color: #0e7490;
  font-size: 0.9rem;
}

.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgb(15 23 42 / 45%);
}

.dialog {
  max-width: min(28rem, 100%);
  max-height: min(85vh, 100%);
  overflow-y: auto;
  padding: 1.25rem 1.35rem;
  border-radius: 12px;
  background: #fff;
  box-shadow:
    0 8px 24px rgb(15 23 42 / 18%),
    0 2px 8px rgb(15 23 42 / 8%);
  border: 1px solid rgb(226 232 240);
}

.dialog-title {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
  font-weight: 600;
  color: #0f172a;
}

.dialog-body {
  margin: 0 0 0.65rem;
  color: #334155;
  font-size: 0.95rem;
  line-height: 1.5;
}

.dialog-body.blocked {
  color: #1e293b;
}

.dialog-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid rgb(241 245 249);
}

.btn {
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  padding: 0.45rem 0.9rem;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid transparent;
}

.btn.primary {
  background: #0f172a;
  color: #fff;
}

.btn.primary:hover {
  background: #1e293b;
}

.btn.ghost {
  background: transparent;
  border-color: rgb(203 213 225);
  color: #334155;
}

.btn.ghost:hover {
  background: #f8fafc;
}
</style>
