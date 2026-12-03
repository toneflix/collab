<template>
  <q-card flat bordered class="m-3 rounded-xl bg-surface-2">
    <q-card-section class="pb-2">
      <div class="flex items-center justify-between gap-2 flex-nowrap!">
        <div class="min-w-0">
          <div class="text-lg font-semibold">Store readiness</div>
          <div class="text-sm text-fg-muted">
            What music stores need. It doesn't stop you publishing here.
          </div>
        </div>
        <q-btn
          flat
          dense
          round
          icon="lucide-refresh-cw"
          aria-label="Check again"
          class="flex-none!"
          :loading="loading"
          @click="send()"
        />
      </div>
    </q-card-section>

    <q-card-section class="pt-0" v-if="readiness">
      <div class="flex items-center gap-3 mb-3 flex-nowrap!">
        <q-linear-progress
          rounded
          size="8px"
          track-color="grey-8"
          :color="readiness.ready ? 'positive' : 'warning'"
          :value="readiness.total ? readiness.passed / readiness.total : 0"
        />
        <span class="text-sm whitespace-nowrap flex-none!">
          {{ readiness.passed }} of {{ readiness.total }}
        </span>
      </div>

      <div class="flex items-center gap-2 text-positive" v-if="readiness.ready">
        <q-icon name="lucide-circle-check" size="20px" />
        Ready for music stores.
      </div>

      <div :key="i" class="mb-2" v-for="(group, i) in groups">
        <div class="mb-1 text-xs font-semibold uppercase text-fg-muted">
          {{ group.title }}
        </div>
        <q-list dense>
          <q-item
            clickable
            class="px-1 rounded-md"
            :key="`${check.trackId}-${check.key}`"
            @click="emit('go', check.tab)"
            v-for="check in group.checks"
          >
            <q-item-section avatar class="min-w-0 pr-2">
              <q-icon name="lucide-circle-alert" color="warning" size="18px" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ check.label }}</q-item-label>
              <q-item-label caption v-if="check.hint">{{ check.hint }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-icon name="lucide-chevron-right" size="16px" />
            </q-item-section>
          </q-item>
        </q-list>
      </div>
    </q-card-section>

    <q-card-section class="pt-0" v-else-if="loading">
      <q-skeleton type="text" width="60%" />
      <q-skeleton type="text" width="40%" />
    </q-card-section>
  </q-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRequest } from 'alova/client';
import { loadStoreReadinessRequest } from 'src/utils/requests/requests';
import type { StoreCheck } from 'src/utils/models';

const props = defineProps<{ releaseId: string | number }>();

const emit = defineEmits<{ go: [tab: StoreCheck['tab']] }>();

const { data: readiness, loading, send } = useRequest(
  () => loadStoreReadinessRequest(props.releaseId),
);

// Missing items, the release's first and then each track's.
const groups = computed(() => {
  const missing = (readiness.value?.checks ?? []).filter((check) => !check.passed);
  const tracks = new Map<string | number, { title: string; checks: StoreCheck[] }>();

  missing
    .filter((check) => check.trackId)
    .forEach((check) => {
      const group = tracks.get(check.trackId!) ?? { title: check.trackTitle || 'Untitled track', checks: [] };

      tracks.set(check.trackId!, { ...group, checks: [...group.checks, check] });
    });

  return [
    { title: 'Release', checks: missing.filter((check) => !check.trackId) },
    ...tracks.values(),
  ].filter((group) => group.checks.length);
});

defineExpose({ refresh: () => send() });
</script>
