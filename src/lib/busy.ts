// Counts the saves, edits and deletes that are still waiting for the server.
// BusyIndicator reads this and shows a small "Please wait…" pill only when one runs slow.

type Listener = () => void;

let pending = 0;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l());
}

export function subscribeBusy(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getBusyCount(): number {
  return pending;
}

/** Marks the work as pending until the promise settles, then passes its result through. */
export async function trackBusy<T>(work: Promise<T>): Promise<T> {
  pending += 1;
  emit();
  try {
    return await work;
  } finally {
    pending = Math.max(0, pending - 1);
    emit();
  }
}
