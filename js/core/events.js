// Tiny event bus. Topics used by core: 'change', 'view', 'ui', 'input'.
export class Bus {
  constructor() { this.m = new Map(); }
  on(topic, fn) {
    if (!this.m.has(topic)) this.m.set(topic, new Set());
    this.m.get(topic).add(fn);
    return () => this.m.get(topic).delete(fn);
  }
  emit(topic, data) { this.m.get(topic)?.forEach((fn) => fn(data)); }
}
