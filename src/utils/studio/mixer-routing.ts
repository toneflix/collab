import type { BusInfo, ChannelSettings, Mixer, Send } from '@toneflix/studio';
import { parseEffects, type StemEffect } from './effects';
import { stemTrackId } from './stem-timeline';

/** A bus as saved: its name, colour, settings and effect chain. */
export interface SavedBus extends BusInfo {
  settings: ChannelSettings;
  effects: StemEffect[];
}

/** Where a stem or bus plays: a bus, the master when left out, and its sends. */
export interface SavedRoute {
  output?: string;
  sends?: Send[];
}

/** The studio's buses and every stem's routes, saved with the track as JSON text. */
export interface SavedMixer {
  buses: SavedBus[];
  /** Stem id → its route */
  tracks: Record<string, SavedRoute>;
}

const MAX_BUSES = 32;
const MAX_SENDS = 16;

const num = (value: unknown, fallback: number, min: number, max: number) => {
  const n = Number(value);

  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

const isId = (value: unknown): value is string => typeof value === 'string' && /^[\w-]{1,64}$/.test(value);

const readRoute = (value: unknown, buses: Set<string>): SavedRoute => {
  const data = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const sends = (Array.isArray(data.sends) ? (data.sends as Record<string, unknown>[]) : [])
    .filter((send) => isId(send?.bus) && buses.has(send.bus))
    .slice(0, MAX_SENDS)
    .map((send) => ({ bus: send.bus as string, level: num(send.level, 1, 0, 1), ...(send.pre === true ? { pre: true } : {}) }));

  return {
    ...(isId(data.output) && buses.has(data.output) ? { output: data.output } : {}),
    ...(sends.length ? { sends } : {}),
  };
};

/** A track's saved mixer, keeping only what makes sense. */
export const readMixer = (value: unknown): SavedMixer => {
  let raw: unknown = value;

  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = null;
    }
  }

  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const list = (Array.isArray(data.buses) ? (data.buses as Record<string, unknown>[]) : [])
    .filter((bus) => isId(bus?.id) && typeof bus.name === 'string')
    .slice(0, MAX_BUSES);
  const ids = new Set(list.map((bus) => bus.id as string));

  const buses = list.map((bus): SavedBus => {
    const settings = (bus.settings && typeof bus.settings === 'object' ? bus.settings : {}) as Record<string, unknown>;

    return {
      id: bus.id as string,
      name: (bus.name as string).slice(0, 60) || 'Bus',
      ...(typeof bus.color === 'string' && /^#[0-9a-f]{6}$/i.test(bus.color) ? { color: bus.color } : {}),
      settings: {
        volume: num(settings.volume, 1, 0, 1),
        pan: num(settings.pan, 0, -1, 1),
        mute: settings.mute === true,
        solo: settings.solo === true,
        ...readRoute(settings, ids),
      },
      effects: parseEffects(bus.effects),
    };
  });

  const tracks: Record<string, SavedRoute> = {};
  const routes = (data.tracks && typeof data.tracks === 'object' ? data.tracks : {}) as Record<string, unknown>;

  for (const [stem, value] of Object.entries(routes)) {
    const route = readRoute(value, ids);

    if (isId(stem) && (route.output || route.sends)) tracks[stem] = route;
  }

  return { buses, tracks };
};

/**
 * The mixer's buses and the routes of the given stems, as saved: empty text
 * when there are no buses. `effectsOf` gives a bus's effect chain.
 */
export const mixerJson = (mixer: Mixer, stems: Iterable<string | number>, effectsOf: (bus: string) => StemEffect[]) => {
  const buses = mixer.buses.map((bus): SavedBus => ({ ...bus, settings: mixer.channel(bus.id).settings, effects: effectsOf(bus.id) }));
  if (!buses.length) return '';

  const tracks: Record<string, SavedRoute> = {};

  for (const stem of stems) {
    const { output, sends } = mixer.channel(stemTrackId(stem)).settings;

    if (output || sends?.length) tracks[String(stem)] = { ...(output ? { output } : {}), ...(sends?.length ? { sends: [...sends] } : {}) };
  }

  return JSON.stringify({ buses, tracks });
};

/**
 * Put a saved mixer on the engine's mixer: its buses, replacing any there,
 * each bus's chain through `loadChain`, then the routes of stems on the
 * timeline. Stem volume, pan, mute and solo stay as they are.
 */
export const applyMixer = async (
  mixer: Mixer,
  value: unknown,
  stems: Iterable<string | number>,
  loadChain: (bus: string, effects: StemEffect[]) => Promise<void>,
) => {
  const saved = readMixer(value);
  const keep = new Set(saved.buses.map((bus) => bus.id));

  for (const bus of mixer.buses) if (!keep.has(bus.id)) mixer.removeBus(bus.id);

  saved.buses.forEach((bus, index) => {
    const info = { id: bus.id, name: bus.name, ...(bus.color ? { color: bus.color } : {}) };

    if (mixer.isBus(bus.id)) mixer.updateBus(bus.id, info);
    else mixer.addBus(info);

    mixer.moveBus(bus.id, index);
  });

  for (const bus of saved.buses) mixer.set(bus.id, { volume: bus.settings.volume, pan: bus.settings.pan, mute: bus.settings.mute, solo: bus.settings.solo });

  for (const bus of saved.buses) mixer.set(bus.id, { output: bus.settings.output, sends: bus.settings.sends ?? [] });

  for (const stem of stems) {
    const route = saved.tracks[String(stem)] ?? {};

    mixer.set(stemTrackId(stem), { output: route.output, sends: route.sends ?? [] });
  }

  for (const bus of saved.buses) await loadChain(bus.id, bus.effects);
};
