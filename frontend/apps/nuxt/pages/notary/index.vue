<script setup lang="ts">
import type { BallotListItemDto } from "~/types/notary-viz";

const { listBallots } = useNotaryBallotsApi();

const filter = ref<"open" | "closed" | "all">("open");
/** Full list from BFF; hub list + dashboard derive client-side (one round-trip). */
const allBallots = ref<BallotListItemDto[] | null>(null);
const loadError = ref<string | null>(null);
const pending = ref(true);

const ballots = computed(() => {
  const all = allBallots.value;
  if (!all) return null;
  if (filter.value === "all") return all;
  return all.filter((b) => b.status === filter.value);
});

async function load() {
  pending.value = true;
  loadError.value = null;
  try {
    allBallots.value = await listBallots();
  } catch (e: unknown) {
    loadError.value =
      e && typeof e === "object" && "statusMessage" in e
        ? String((e as { statusMessage?: string }).statusMessage)
        : "Could not load ballots.";
    allBallots.value = null;
  } finally {
    pending.value = false;
  }
}

onMounted(() => {
  void load();
});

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
  <div class="page">
    <header class="hero">
      <p class="eyebrow">Notary hub · STA-100</p>
      <h1>Ballots</h1>
      <p class="lede">
        Blind participation view: you see who has voted and aggregate totals — other notaries’
        choices are never listed (see STA-94 requirements doc in the tracker).
      </p>
    </header>

    <section class="dash-card">
      <NotaryHubDashboard :items="allBallots" :pending="pending" />
    </section>

    <div class="toolbar">
      <label class="filter">
        <span class="sr-only">Ballot filter</span>
        <select v-model="filter">
          <option value="open">Open ballots</option>
          <option value="closed">Closed (history)</option>
          <option value="all">All</option>
        </select>
      </label>
    </div>

    <main class="card">
      <p v-if="pending" class="muted">Loading…</p>
      <p v-else-if="loadError" class="err">{{ loadError }}</p>
      <ul v-else-if="ballots?.length" class="list">
        <li v-for="b in ballots" :key="b.id">
          <NuxtLink class="row" :to="`/notary/ballots/${b.id}`">
            <span class="title">{{ b.title }}</span>
            <span class="meta">
              <span :class="['pill', b.status]">{{ b.status }}</span>
              <span class="deadline">Closes {{ formatWhen(b.deadline) }}</span>
            </span>
            <span class="participation">
              {{ b.participation.votedCount }} / {{ b.participation.eligibleCount }} voted
              <span v-if="b.viewerHasVoted" class="you">· You voted</span>
            </span>
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="muted">
        No ballots in this filter. Try “Closed (history)” or “All”.
      </p>

      <nav class="foot">
        <NuxtLink to="/">Home</NuxtLink>
        ·
        <NuxtLink to="/notary/demo">Demo role picker</NuxtLink>
      </nav>
    </main>
  </div>
</template>

<style scoped>
.page {
  min-height: 100vh;
  margin: 0 auto;
  max-width: min(44rem, 100%);
  padding: 2.5rem 1.5rem 3rem;
  font-family:
    system-ui,
    -apple-system,
    "Segoe UI",
    Roboto,
    sans-serif;
  line-height: 1.55;
  color: #0f172a;
  background: linear-gradient(160deg, #f8fafc 0%, #e2e8f0 100%);
}

.hero {
  margin-bottom: 1.25rem;
}

.eyebrow {
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  margin: 0 0 0.35rem;
}

h1 {
  margin: 0 0 0.35rem;
  font-size: 1.65rem;
}

.lede {
  margin: 0;
  color: #475569;
  font-size: 0.95rem;
}

.dash-card {
  background: #fff;
  border-radius: 12px;
  padding: 1.25rem 1.2rem 1.1rem;
  margin-bottom: 1rem;
  border: 1px solid rgb(226 232 240 / 0.95);
  box-shadow: 0 4px 12px rgb(15 23 42 / 6%);
}

.toolbar {
  margin-bottom: 1rem;
}

.filter select {
  font: inherit;
  padding: 0.35rem 0.5rem;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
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

.card {
  background: #fff;
  border-radius: 12px;
  padding: 1.25rem 1.2rem;
  border: 1px solid rgb(226 232 240 / 0.95);
  box-shadow: 0 4px 12px rgb(15 23 42 / 6%);
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.25rem;
  padding: 0.85rem 0.75rem;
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
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  font-size: 0.82rem;
  color: #64748b;
}

.pill {
  display: inline-block;
  padding: 0.12rem 0.45rem;
  border-radius: 999px;
  font-size: 0.72rem;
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

.participation {
  font-size: 0.82rem;
  color: #334155;
}

.you {
  color: #0369a1;
  font-weight: 600;
}

.muted {
  color: #64748b;
  margin: 0;
}

.err {
  color: #991b1b;
  margin: 0;
}

.foot {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid #e2e8f0;
  font-size: 0.88rem;
}

.foot a {
  color: #0f172a;
  font-weight: 600;
}
</style>
