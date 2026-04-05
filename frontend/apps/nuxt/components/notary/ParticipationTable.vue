<script setup lang="ts">
import type { NotaryParticipationRow } from "~/types/notary-viz";

defineProps<{
  rows: NotaryParticipationRow[];
}>();
</script>

<template>
  <div class="table-wrap">
    <table class="tbl">
      <caption class="sr-only">
        Notary participation. Other notaries’ vote choices are not listed.
      </caption>
      <thead>
        <tr>
          <th scope="col">Notary</th>
          <th scope="col">Participated</th>
          <th scope="col">Recorded choice</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="r in rows"
          :key="r.notaryId"
          :class="{ viewer: r.isViewer }"
        >
          <th scope="row">{{ r.displayName }}</th>
          <td>{{ r.hasVoted ? "Yes" : "No" }}</td>
          <td>
            <template v-if="r.isViewer && r.hasVoted && r.viewerOptionLabel">
              {{ r.viewerOptionLabel }}
            </template>
            <template v-else-if="r.isViewer && !r.hasVoted">—</template>
            <template v-else>—</template>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table-wrap {
  overflow-x: auto;
  border-radius: 8px;
  border: 1px solid rgb(226 232 240);
}

.tbl {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
  text-align: left;
}

.tbl th,
.tbl td {
  padding: 0.5rem 0.65rem;
  border-bottom: 1px solid #f1f5f9;
}

.tbl thead th {
  background: #f8fafc;
  font-weight: 600;
}

.tbl tbody tr.viewer {
  background: #f0f9ff;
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
