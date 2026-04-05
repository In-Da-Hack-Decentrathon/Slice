<script setup lang="ts">
import type { BallotListItemDto } from "~/types/notary-viz";

const props = defineProps<{
  items: BallotListItemDto[] | null;
  pending?: boolean;
}>();

const stats = computed(() => {
  const items = props.items ?? [];
  const open = items.filter((b) => b.status === "open");
  const closed = items.filter((b) => b.status === "closed");
  const needVote = open.filter((b) => !b.viewerHasVoted).length;
  return {
    open: open.length,
    closed: closed.length,
    needVote,
    total: items.length,
  };
});

/** Open ballots first, then closed; by deadline ascending. */
const rowsForBars = computed(() => {
  const items = [...(props.items ?? [])];
  return items.sort((a, b) => {
    if (a.status !== b.status) return a.status === "open" ? -1 : 1;
    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  });
});

function participationPct(b: BallotListItemDto) {
  const { votedCount, eligibleCount } = b.participation;
  if (!eligibleCount) return 0;
  return Math.round((100 * votedCount) / eligibleCount);
}

function formatWhen(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
</script>

<template>
  <section class="dash" aria-labelledby="notary-dash-heading">
    <h2 id="notary-dash-heading">Dashboard</h2>
    <p class="hint">
      Aggregate participation only — other notaries’ vote choices stay hidden (STA-94).
    </p>

    <p v-if="pending" class="muted">Loading overview…</p>

    <template v-else-if="items?.length">
      <ul class="stats" aria-label="Ballot summary counts">
        <li>
          <span class="num">{{ stats.open }}</span>
          <span class="lbl">Open</span>
        </li>
        <li>
          <span class="num">{{ stats.closed }}</span>
          <span class="lbl">Closed</span>
        </li>
        <li :class="{ warn: stats.needVote > 0 }">
          <span class="num">{{ stats.needVote }}</span>
          <span class="lbl">Open · your vote pending</span>
        </li>
      </ul>

      <figure class="bars" aria-label="Participation by ballot">
        <figcaption>Participation by ballot</figcaption>
        <ul>
          <li v-for="b in rowsForBars" :key="b.id">
            <NuxtLink class="row" :to="`/notary/ballots/${b.id}`">
              <span class="title">{{ b.title }}</span>
              <span class="meta">
                <span :class="['pill', b.status]">{{ b.status }}</span>
                <span class="deadline">{{ formatWhen(b.deadline) }}</span>
              </span>
              <div
                class="bar"
                role="img"
                :aria-label="`${b.title}: ${b.participation.votedCount} of ${b.participation.eligibleCount} notaries participated`"
              >
                <span
                  class="fill"
                  :style="{
                    width: `${participationPct(b)}%`,
                  }"
                />
              </div>
              <span class="pct" aria-hidden="true">
                {{ b.participation.votedCount }}/{{ b.participation.eligibleCount }}
                ({{ participationPct(b) }}%)
              </span>
            </NuxtLink>
          </li>
        </ul>
      </figure>
    </template>

    <p v-else class="muted">No ballots to summarize.</p>
  </section>
</template>

<style scoped>
.dash {
  margin-bottom: 1.5rem;
}

.dash h2 {
  margin: 0 0 0.35rem;
  font-size: 1.1rem;
}

.hint {
  margin: 0 0 1rem;
  font-size: 0.85rem;
  color: #64748b;
}

.muted {
  color: #64748b;
  margin: 0;
}

.stats {
  list-style: none;
  margin: 0 0 1.25rem;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
}

.stats > li {
  flex: 1 1 7rem;
  min-width: 6rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 0.65rem 0.75rem;
  text-align: center;
}

.stats > li.warn {
  border-color: #fcd34d;
  background: #fffbeb;
}

.num {
  display: block;
  font-size: 1.35rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
}

.lbl {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #64748b;
}

.bars {
  margin: 0;
}

.bars figcaption {
  font-weight: 600;
  font-size: 0.9rem;
  margin-bottom: 0.65rem;
  color: #0f172a;
}

.bars > ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.35rem;
  padding: 0.65rem 0.75rem;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  text-decoration: none;
  color: inherit;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}

.row:hover {
  border-color: #cbd5e1;
  background: #f8fafc;
}

.title {
  font-weight: 600;
  color: #0f172a;
  font-size: 0.92rem;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  align-items: center;
  font-size: 0.78rem;
  color: #64748b;
}

.pill {
  display: inline-block;
  padding: 0.1rem 0.4rem;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.pill.open {
  background: #d1fae5;
  color: #065f46;
}

.pill.closed {
  background: #e2e8f0;
  color: #475569;
}

.bar {
  height: 0.55rem;
  background: #e2e8f0;
  border-radius: 6px;
  overflow: hidden;
}

.fill {
  display: block;
  height: 100%;
  border-radius: 6px;
  min-width: 2px;
  background: linear-gradient(90deg, #0369a1, #0ea5e9);
}

.pct {
  font-size: 0.78rem;
  font-variant-numeric: tabular-nums;
  color: #334155;
}
</style>
