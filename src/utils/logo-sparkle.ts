type Listener = () => void;

const listeners = new Set<Listener>();

/** Notifies mounted Logo components to play the fairy shimmer & sparkle animation. */
export function triggerLogoSparkle(): void {
  listeners.forEach((fn) => fn());
}

export function subscribeLogoSparkle(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
