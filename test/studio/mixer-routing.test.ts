import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mixer } from '@toneflix/studio';
import { applyMixer, mixerJson, readMixer } from '../../src/utils/studio/mixer-routing';

/** Enough of Web Audio for the mixer to route. */
class FakeNode {
  gain = { value: 1, setTargetAtTime(v: number) { this.value = v; } };
  pan = { value: 0, setTargetAtTime(v: number) { this.value = v; } };
  connect<T>(target: T) {
    return target;
  }
  disconnect() {}
}

const fakeMixer = () =>
  new Mixer({
    currentTime: 0,
    destination: new FakeNode(),
    createGain: () => new FakeNode(),
    createStereoPanner: () => new FakeNode(),
  } as unknown as BaseAudioContext);

test('buses and routes save and load back', async () => {
  const mixer = fakeMixer();
  const verb = mixer.addBus({ name: 'Reverb', color: '#8b7cf6' });
  const drums = mixer.addBus({ name: 'Drums' });

  mixer.set('stem-1', { output: drums.id, volume: 0.5 });
  mixer.set('stem-2', { sends: [{ bus: verb.id, level: 0.4, pre: true }] });
  mixer.set(drums.id, { volume: 0.7, sends: [{ bus: verb.id, level: 0.2 }] });

  const saved = mixerJson(mixer, [1, 2, 3], (bus) => (bus === verb.id ? [{ type: 'tf-reverb', params: {} } as never] : []));
  const copy = fakeMixer();
  const chains: string[] = [];

  copy.addBus({ name: 'Stale' });
  await applyMixer(copy, saved, [1, 2, 3], async (bus) => void chains.push(bus));

  assert.deepEqual(
    copy.buses.map((bus) => bus.name),
    ['Reverb', 'Drums'],
  );
  assert.equal(copy.channel('stem-1').settings.output, drums.id);
  assert.equal(copy.channel('stem-1').settings.volume, 1, 'stem volume is the stem meta’s job');
  assert.deepEqual(copy.channel('stem-2').settings.sends, [{ bus: verb.id, level: 0.4, pre: true }]);
  assert.equal(copy.channel(drums.id).settings.volume, 0.7);
  assert.deepEqual(chains, [verb.id, drums.id]);
  assert.equal(mixerJson(copy, [1, 2, 3], () => []), mixerJson(mixer, [1, 2, 3], () => []));
});

test('no buses saves as empty text and clears routes on load', async () => {
  const mixer = fakeMixer();

  assert.equal(mixerJson(mixer, [1], () => []), '');

  const bus = mixer.addBus();

  mixer.set('stem-1', { output: bus.id });
  await applyMixer(mixer, '', [1], async () => undefined);

  assert.deepEqual(mixer.buses, []);
  assert.equal(mixer.channel('stem-1').settings.output, undefined);
});

test('junk in a saved mixer is dropped', () => {
  const read = readMixer(
    JSON.stringify({
      buses: [{ id: 'b1', name: 'Verb', settings: { volume: 9, output: 'nowhere' } }, { id: 'bad id!', name: 'x' }, { name: 'no id' }],
      tracks: { 1: { output: 'b1', sends: [{ bus: 'gone', level: 1 }] }, 2: { output: 'gone' } },
    }),
  );

  assert.equal(read.buses.length, 1);
  assert.equal(read.buses[0]!.settings.volume, 1);
  assert.equal(read.buses[0]!.settings.output, undefined);
  assert.deepEqual(read.tracks, { 1: { output: 'b1' } });
  assert.deepEqual(readMixer('not json'), { buses: [], tracks: {} });
});
