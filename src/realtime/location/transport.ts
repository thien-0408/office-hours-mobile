import { createStubTransport } from './stubTransport';
import type { LiveLocationTransport } from './types';

// In-memory transport for tests and deliberate offline previews.
let current: LiveLocationTransport = createStubTransport();

/** Module-level so screens and hooks need no provider; swap it once at app start. */
export function getLiveLocationTransport(): LiveLocationTransport {
  return current;
}

export function setLiveLocationTransport(next: LiveLocationTransport): void {
  current = next;
}
