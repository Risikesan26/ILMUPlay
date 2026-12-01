import { describe, it, expect } from 'vitest';
import {
  ProgressStore,
  MemoryBackend,
  createEmptyProgress,
  makeProgramRecord,
  SCHEMA_VERSION,
} from '../src/storage/progress';

describe('progress store', () => {
  it('starts empty and persists across instances (reopen simulation)', () => {
    const backend = new MemoryBackend();
    const store = new ProgressStore(backend);
    store.completeMission('wau-adventure', 'm1', makeProgramRecord('code', null, 'text'), 12345);
    store.recordBestScore('wau-adventure', 42);

    const reopened = new ProgressStore(backend);
    expect(reopened.isCompleted('wau-adventure', 'm1')).toBe(true);
    expect(reopened.get().games['wau-adventure']!.bestScore).toBe(42);
    expect(reopened.getStudentProgram('wau-adventure', 'm1')).toBe('code');
  });

  it('tracks attempts and hint usage per mission', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.recordAttempt('wau-adventure', 'm2');
    store.recordAttempt('wau-adventure', 'm2');
    store.recordHint('wau-adventure', 'm2', 2);
    const mission = store.get().games['wau-adventure']!.missions['m2']!;
    expect(mission.attempts).toBe(2);
    expect(mission.hintLevelUsed).toBe(2);
  });

  it('keeps completion timestamps and time-to-complete', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.completeMission('wau-adventure', 'm3', makeProgramRecord('x', null, 'text'), 5000);
    const mission = store.get().games['wau-adventure']!.missions['m3']!;
    expect(mission.completedAt).toBeGreaterThan(0);
    expect(mission.completionTimeMs).toBe(5000);
  });

  it('reset clears everything for classroom testing', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.completeMission('wau-adventure', 'm1', makeProgramRecord('code', null, 'text'), 1);
    store.reset();
    expect(store.isCompleted('wau-adventure', 'm1')).toBe(false);
    expect(store.completedMissionIds('wau-adventure')).toEqual([]);
  });

  it('writes a versioned schema', () => {
    const backend = new MemoryBackend();
    const store = new ProgressStore(backend);
    store.recordBestScore('wau-adventure', 10);
    const raw = JSON.parse(backend.getItem('ilmuplay-go:progress')!);
    expect(raw.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('survives corrupted JSON by starting fresh', () => {
    const backend = new MemoryBackend();
    backend.setItem('ilmuplay-go:progress', '{{{not json');
    const store = new ProgressStore(backend);
    expect(store.get().schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('migrates unknown future versions by keeping known fields', () => {
    const backend = new MemoryBackend();
    backend.setItem(
      'ilmuplay-go:progress',
      JSON.stringify({ ...createEmptyProgress(), schemaVersion: 99, currentMissionId: 'm4' }),
    );
    const store = new ProgressStore(backend);
    const data = store.get();
    expect(data.schemaVersion).toBe(SCHEMA_VERSION);
    expect(data.currentMissionId).toBe('m4');
  });

  it('best score only grows', () => {
    const store = new ProgressStore(new MemoryBackend());
    store.recordBestScore('wau-adventure', 100);
    store.recordBestScore('wau-adventure', 50);
    expect(store.get().games['wau-adventure']!.bestScore).toBe(100);
  });
});
