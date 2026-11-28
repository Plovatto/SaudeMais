import { vi } from 'vitest';

class TestPointerEvent extends MouseEvent {
  pointerId: number;
  constructor(type: string, init: MouseEventInit & { pointerId?: number } = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
  }
}

export function stubPointerEvent() {
  vi.stubGlobal('PointerEvent', TestPointerEvent);
}
