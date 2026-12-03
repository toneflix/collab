<template>
  <div class="grid grid-cols-1 gap-y-4 md:grid-cols-3 md:gap-x-4">
    <div class="md:col-span-1">
      <label class="block mb-2 text-xl text-gray-400">ISRC</label>
      <q-input
        outlined
        color="primary"
        class="custom-q-class no-fill"
        input-class="custom-input-class"
        placeholder="e.g. USS1Z2600001"
        :error="!!fieldError('isrc')"
        :error-message="fieldError('isrc')"
        v-model="form.isrc"
        @update:model-value="clear('isrc')"
      />
    </div>
    <div class="md:col-span-1">
      <label class="block mb-2 text-xl text-gray-400">ISWC</label>
      <q-input
        outlined
        color="primary"
        class="custom-q-class no-fill"
        input-class="custom-input-class"
        hint="Optional"
        placeholder="e.g. T-034.524.680-1"
        :error="!!fieldError('iswc')"
        :error-message="fieldError('iswc')"
        v-model="form.iswc"
        @update:model-value="clear('iswc')"
      />
    </div>
    <div class="md:col-span-1">
      <label class="block mb-2 text-xl text-gray-400">Language</label>
      <q-select
        outlined
        clearable
        emit-value
        map-options
        color="primary"
        class="custom-q-class no-fill"
        label="Same as release"
        :options="languages"
        :error="!!fieldError('language')"
        :error-message="fieldError('language')"
        v-model="form.language"
      />
    </div>

    <div class="md:col-span-3">
      <label class="block mb-2 text-xl text-gray-400">Credits</label>
      <div
        class="flex items-start gap-2 mb-2 flex-nowrap!"
        :key="i"
        v-for="(person, i) in contributors"
      >
        <q-input
          dense
          outlined
          color="primary"
          class="custom-q-class no-fill min-w-0"
          placeholder="Full name"
          :error="!!fieldError(`contributors.${i}.name`)"
          :error-message="fieldError(`contributors.${i}.name`)"
          v-model="person.name"
        />
        <q-select
          dense
          outlined
          emit-value
          map-options
          color="primary"
          class="custom-q-class no-fill w-32 md:w-48 flex-none!"
          :options="contributorRoles"
          :error="!!fieldError(`contributors.${i}.role`)"
          :error-message="fieldError(`contributors.${i}.role`)"
          v-model="person.role"
        />
        <q-btn
          flat
          dense
          round
          icon="lucide-x"
          class="mt-1 flex-none!"
          aria-label="Remove credit"
          @click="remove(i)"
        />
      </div>
      <div class="flex gap-2">
        <q-btn
          dense
          no-caps
          outline
          color="primary"
          icon="lucide-plus"
          label="Add credit"
          class="px-3 flex-none!"
          :disable="contributors.length >= MAX_CREDITS"
          @click="add('', contributors.length ? 'producer' : 'composer')"
        />
        <q-btn
          dense
          no-caps
          flat
          color="primary"
          class="px-3 flex-none!"
          :label="`Add ${composer} as composer`"
          @click="add(composer!, 'composer')"
          v-if="composer && !hasComposer"
        />
      </div>
      <p class="mt-1 text-xs text-grey-6" v-if="!hasComposer">
        Stores need at least one composer.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { contributorRoles, storeLanguages } from 'src/utils/presets';
import type { Track, TrackContributor, UploadData } from 'src/utils/models';

const MAX_CREDITS = 30;

const props = defineProps<{
  /** The track's place in the release form's tracks list */
  index: number;
  /** The release's composer, offered as the first credit */
  composer?: string;
}>();

const form = defineModel<Track & UploadData>('form', { required: true });

const errors = defineModel<Record<string, string>>('errors', {
  required: false,
  default: () => ({}),
});

const languages = storeLanguages();

const contributors = computed<TrackContributor[]>(() => form.value.contributors ?? []);

const hasComposer = computed(() =>
  contributors.value.some((person) => person.role === 'composer' && person.name.trim()),
);

const fieldError = (field: string) => errors.value[`tracks.${props.index}.${field}`];

const clear = (field: string) => delete errors.value[`tracks.${props.index}.${field}`];

const add = (name: string, role: string) => {
  form.value.contributors = [...contributors.value, { name, role }];
};

const remove = (i: number) => {
  form.value.contributors = contributors.value.filter((_, j) => j !== i);
};
</script>
