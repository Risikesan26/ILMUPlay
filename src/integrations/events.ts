/** Minimal typed event emitter used by the game engine facade. */

type Listener = (payload: unknown) => void;

export class EventEmitter<EventType extends string> {
  private listeners = new Map<EventType, Set<Listener>>();

  on(type: EventType, listener: Listener): () => void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    set.add(listener);
    return () => set.delete(listener);
  }

  emit(type: EventType, payload: unknown): void {
    const set = this.listeners.get(type);
    if (!set) return;
    for (const listener of set) {
      listener(payload);
    }
  }

  removeAll(): void {
    this.listeners.clear();
  }
}
