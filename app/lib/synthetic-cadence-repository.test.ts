import assert from 'node:assert/strict';
import test from 'node:test';
import { canonicalSyntheticData, createSyntheticCadenceRepository, SYNTHETIC_STORAGE_KEY } from './synthetic-cadence-repository.ts';
import { summarizeWeek } from './training.ts';

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

test('canonical repository contains the complete fictional decision context', () => {
  const data = createSyntheticCadenceRepository().getDashboard();
  assert.equal(data.profile.name, 'Maya Chen');
  assert.equal(data.today_workout.duration_minutes, 75);
  assert.equal(data.protected_sessions[0]?.day, 'Saturday');
  assert.equal(summarizeWeek(data.activities, data.readiness.updated_at.slice(0, 10)).totalLoad, 160);
});

test('browser-local mutations survive repository recreation and reset canonically', () => {
  const storage = memoryStorage();
  const first = createSyntheticCadenceRepository(storage);
  first.updateProfile({ ...first.getDashboard().profile, name: 'Local demo edit' });

  const reloaded = createSyntheticCadenceRepository(storage);
  assert.equal(reloaded.getDashboard().profile.name, 'Local demo edit');
  assert.equal(reloaded.reset().profile.name, canonicalSyntheticData.profile.name);
  assert.equal(storage.getItem(SYNTHETIC_STORAGE_KEY), null);
});

test('separate browser stores cannot overwrite one another', () => {
  const visitorA = createSyntheticCadenceRepository(memoryStorage());
  const visitorB = createSyntheticCadenceRepository(memoryStorage());
  visitorA.updateProfile({ ...visitorA.getDashboard().profile, name: 'Visitor A' });
  assert.equal(visitorB.getDashboard().profile.name, 'Maya Chen');
});

test('invalid local state falls back to the canonical fixture', () => {
  const storage = memoryStorage();
  storage.setItem(SYNTHETIC_STORAGE_KEY, JSON.stringify({ context_version: 'synthetic-v1' }));
  assert.equal(createSyntheticCadenceRepository(storage).getDashboard().profile.name, 'Maya Chen');
});
