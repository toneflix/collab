<template>
  <q-dialog v-model="open">
    <q-card dark class="daw-guide">
      <q-card-section class="flex items-center gap-2 py-3">
        <div class="font-bold">Connect your DAW</div>
        <q-space />
        <IconBtn icon="lucide-x" aria-label="Close" v-close-popup />
      </q-card-section>

      <q-tabs
        v-model="tab"
        dense
        align="left"
        active-color="toneflix"
        indicator-color="toneflix"
        class="px-2 text-grey-5"
      >
        <q-tab name="daws" label="Your DAW" no-caps />
        <q-tab name="files" label="Move files" no-caps />
        <q-tab name="sync" label="Play in step" no-caps />
      </q-tabs>
      <q-separator dark />

      <q-tab-panels v-model="tab" animated dark class="bg-transparent text-sm">
        <q-tab-panel name="daws" class="daw-guide__panel">
          <p class="text-grey-5">Pick your DAW to see what works with it.</p>
          <div class="daw-guide__daws">
            <div :key="daw.name" class="daw-guide__daw" v-for="daw in DAWS">
              <div class="font-bold">{{ daw.name }}</div>
              <ul class="pl-5 mt-1 space-y-1 list-disc text-grey-4">
                <li :key="way" v-for="way in daw.ways">{{ way }}</li>
              </ul>
            </div>
          </div>
        </q-tab-panel>

        <q-tab-panel name="files" class="daw-guide__panel">
          <p class="text-grey-5">
            Use the project files button
            <q-icon name="lucide-folder-output" size="16px" />
            in the studio toolbar.
          </p>
          <h3>Take a track to your DAW</h3>
          <ul class="pl-5 space-y-2 list-disc">
            <li>
              <b>Stems</b> work in every DAW. You get one WAV file per stem, all
              starting at the very beginning, so drop them at the start of bar 1
              and they line up. Volume, pan, automation and effects are printed
              in. Instrument parts also come as a MIDI file, and a Read me notes
              the tempo and markers.
            </li>
            <li>
              <b>DAWproject</b> opens in Bitwig Studio, Studio One and Cubase
              with tracks, clips, fades, mix, automation, markers and tempo.
              Effects stay behind, so use stems when the sound matters.
            </li>
            <li>
              <b>REAPER project</b> is a zip with the .rpp and its audio.
              Effects stay behind.
            </li>
            <li>
              <b>MIDI</b> holds the notes of the synth, drums and sampler stems.
            </li>
          </ul>
          <template v-if="!readonly">
            <h3>Bring a project here</h3>
            <ul class="pl-5 space-y-2 list-disc">
              <li>
                Pick <b>Import the tracks of a project</b>. Each track becomes a
                new stem with its clips, mix, automation and markers.
              </li>
              <li>
                <b>Bitwig, Studio One, Cubase:</b> export a .dawproject and pick
                it.
              </li>
              <li>
                <b>Ableton Live:</b> pick the set's .als file together with the
                audio files it plays, from the project's Samples folder. Using
                <b>File > Collect All and Save</b> in Live first puts them all
                in one place.
              </li>
              <li>
                <b>REAPER:</b> pick the .rpp with its audio files, or a zip of
                the project folder.
              </li>
              <li>
                A track that plays several audio files is mixed into one stem.
                Effects and plugins aren't brought in.
              </li>
            </ul>
          </template>
        </q-tab-panel>

        <q-tab-panel name="sync" class="daw-guide__panel">
          <p class="text-grey-5">
            Use the sync button
            <q-icon name="lucide-cable" size="16px" />
            in the studio toolbar. Sync keeps play, position and tempo together.
            Audio still plays from each app on its own.
          </p>

          <h3>MIDI clock: any DAW or drum machine</h3>
          <ol class="pl-5 space-y-1 list-decimal">
            <li>
              Use Chrome or Edge on a computer. Other browsers have no MIDI.
            </li>
            <li>
              To link apps on one computer, add a virtual MIDI port:
              <b>IAC Driver</b> in Audio MIDI Setup on a Mac, or
              <a
                href="https://www.tobias-erichsen.de/software/loopmidi.html"
                target="_blank"
                rel="noopener"
                class="text-toneflix"
                >loopMIDI</a
              >
              on Windows.
            </li>
            <li>
              In Sync, press <b>Allow MIDI</b>, then send clock to that port, or
              follow clock from it.
            </li>
            <li>
              In your DAW, turn on MIDI clock sync for the same port: send it if
              Toneflix follows, receive it if Toneflix leads.
            </li>
          </ol>

          <h3>Ableton Link: Live, Bitwig, Traktor and Link apps</h3>
          <ol class="pl-5 space-y-1 list-decimal">
            <li>
              Install the
              <a
                :href="BRIDGE_URL"
                target="_blank"
                rel="noopener"
                class="text-toneflix"
                >Toneflix Studio bridge app</a
              >
              and open it. It sits in the menu bar or system tray.
            </li>
            <li>
              The first time, it asks whether to let {{ site }} use it. Choose
              <b>Allow</b>.
            </li>
            <li>
              In Sync, press <b>Join Link</b>, and turn on Link in your other
              apps. The tempo, bars and play are now shared.
            </li>
          </ol>

          <template v-if="!readonly">
            <h3>REAPER: edit in both at once</h3>
            <ol class="pl-5 space-y-1 list-decimal">
              <li>Install and open the bridge app as above.</li>
              <li>From its menu, choose <b>Install the REAPER script…</b></li>
              <li>
                In REAPER, open <b>Actions > Show action list</b>, choose
                <b>New action > Load ReaScript…</b>, pick
                <b>Toneflix Studio/toneflix-sync.lua</b>
                and run it.
              </li>
              <li>In Sync, press <b>Sync with REAPER</b>.</li>
            </ol>
            <p class="mt-2 text-grey-5">
              Stems appear in REAPER and REAPER's tracks appear here. Clips,
              mix, automation, play and position follow both ways. Audio you
              record or add in REAPER is saved here as new stems, and a stem
              removed in REAPER asks before it is removed here. Save in the
              studio to keep the arrangement.
            </p>
          </template>

          <p class="mt-4 text-grey-5">
            The bridge installers aren't signed yet. On a Mac, right click the
            app and choose <b>Open</b> the first time. On Windows, choose
            <b>More info > Run anyway</b>.
          </p>
        </q-tab-panel>
      </q-tab-panels>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { BRIDGE_URL } from 'src/utils/studio/bridge';

/**
 * How to work with the studio from another DAW: which way suits each DAW,
 * moving project files both ways, and playing in step through sync.
 */
const props = defineProps<{
  readonly?: boolean;
}>();

const open = defineModel<boolean>({ default: false });
const tab = ref<'daws' | 'files' | 'sync'>('daws');
const site = typeof window === 'undefined' ? 'this site' : window.location.host;

const DAWS = [
  {
    name: 'Ableton Live',
    ways: [
      'Stems out',
      ...(props.readonly ? [] : ['Live sets in (.als)']),
      'Play in step with Link or MIDI clock',
    ],
  },
  {
    name: 'Bitwig Studio',
    ways: ['DAWproject both ways', 'Play in step with Link or MIDI clock'],
  },
  {
    name: 'Studio One, Cubase',
    ways: ['DAWproject both ways', 'Play in step with MIDI clock'],
  },
  {
    name: 'REAPER',
    ways: [
      'REAPER projects both ways',
      ...(props.readonly ? [] : ['Edit in both at once with live sync']),
      'MIDI clock',
    ],
  },
  {
    name: 'Logic Pro, FL Studio, Pro Tools',
    ways: ['Stems and MIDI out', 'Play in step with MIDI clock'],
  },
];
</script>

<style lang="scss" scoped>
.daw-guide {
  width: min(40rem, calc(100vw - 2rem));
  max-height: min(44rem, calc(100vh - 3rem));
  display: flex;
  flex-direction: column;

  :deep(.q-tab-panels) {
    overflow-y: auto;
  }

  &__panel {
    h3 {
      margin: 1rem 0 0.5rem;
      font-size: 0.9375rem;
      font-weight: 700;
      line-height: 1.4;
    }
  }

  &__daws {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    gap: 0.75rem;
    margin-top: 0.75rem;
  }

  &__daw {
    padding: 0.75rem;
    border: 1px solid var(--tf-border);
    border-radius: var(--tf-radius-lg);
  }
}
</style>
