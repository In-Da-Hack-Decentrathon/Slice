<script setup lang="ts">
import type { BallotTotalsSlice } from "~/types/notary-viz";

const props = defineProps<{
  totals: BallotTotalsSlice[];
}>();

const maxCount = computed(() =>
  Math.max(1, ...props.totals.map((t) => t.count)),
);

function fillClass(optionId: string) {
  if (optionId === "opt-yes") return "fill-yes";
  if (optionId === "opt-no") return "fill-no";
  if (optionId === "opt-abs") return "fill-abs";
  return "fill-default";
}
</script>

<template>
  <figure class="chart" aria-label="Vote totals by option">
    <figcaption>Totals (aggregate only)</figcaption>
    <ul>
      <li v-for="t in totals" :key="t.optionId">
        <span class="label">{{ t.label }}</span>
        <div
          class="bar"
          role="img"
          :aria-label="`${t.label}: ${t.count} votes`"
        >
          <span
            class="fill"
            :class="fillClass(t.optionId)"
            :style="{ width: `${(t.count / maxCount) * 100}%` }"
          />
        </div>
        <span class="count" aria-hidden="true">{{ t.count }}</span>
      </li>
    </ul>
  </figure>
</template>

<style scoped>
.chart {
  margin: 0;
}

figcaption {
  font-weight: 600;
  font-size: 0.9rem;
  margin-bottom: 0.65rem;
  color: #0f172a;
}

ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

li {
  display: grid;
  grid-template-columns: 6.5rem 1fr 2rem;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.88rem;
}

.label {
  color: #334155;
}

.bar {
  height: 0.65rem;
  background: #e2e8f0;
  border-radius: 6px;
  overflow: hidden;
}

.fill {
  display: block;
  height: 100%;
  border-radius: 6px;
  min-width: 2px;
}

.fill.fill-yes {
  background: linear-gradient(90deg, #047857, #10b981);
}

.fill.fill-no {
  background: linear-gradient(90deg, #b91c1c, #ef4444);
}

.fill.fill-abs {
  background: linear-gradient(90deg, #64748b, #94a3b8);
}

.fill.fill-default {
  background: linear-gradient(90deg, #0369a1, #0ea5e9);
}

.count {
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
  font-weight: 600;
}
</style>
