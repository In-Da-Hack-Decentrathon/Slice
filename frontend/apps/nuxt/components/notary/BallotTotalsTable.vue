<script setup lang="ts">
import type { BallotTotalsSlice } from "~/types/notary-viz";

defineProps<{
  totals: BallotTotalsSlice[];
}>();
</script>

<template>
  <div class="wrap">
    <p class="hint">Same totals as the graph — single visualization DTO (AC5).</p>
    <table class="tbl">
      <caption class="sr-only">Aggregate vote counts by option</caption>
      <thead>
        <tr>
          <th scope="col">Option</th>
          <th scope="col" class="n">Votes</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="t in totals" :key="t.optionId">
          <th scope="row">{{ t.label }}</th>
          <td class="n">{{ t.count }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.wrap {
  font-size: 0.9rem;
}

.hint {
  margin: 0 0 0.65rem;
  color: #64748b;
  font-size: 0.82rem;
}

.tbl {
  width: 100%;
  border-collapse: collapse;
  color: #0f172a;
}

.tbl th,
.tbl td {
  border: 1px solid #e2e8f0;
  padding: 0.45rem 0.55rem;
  text-align: left;
}

.tbl thead th {
  background: #f8fafc;
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
}

.n {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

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
</style>
