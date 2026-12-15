/**
 * How long to wait before the next read while a Take processes.
 *
 * Each read of the project list is a backend request, and each backend
 * request is a database read the hosted database logs and bills (Supabase
 * quotas, December 2026). A Take usually settles within a minute or two, so
 * the first reads stay quick and later ones space out: every 2 s for the
 * first 45 s, every 4 s up to 3 minutes, then every 8 s. A Take that settles
 * late is seen at most a few seconds later; record → Ideal Text → next Take
 * is never blocked.
 */
export function processingPollDelay(elapsedMs: number): number {
  if (elapsedMs < 45_000) return 2_000;
  if (elapsedMs < 180_000) return 4_000;
  return 8_000;
}

/**
 * Run `read` now and then again after each processingPollDelay, measured from
 * the start. Returns the stop function. The next read is scheduled only after
 * the previous one is called, so reads never overlap on a slow network.
 */
export function pollWhileProcessing(read: () => void, now: () => number = Date.now): () => void {
  const started = now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const tick = () => {
    if (stopped) return;
    read();
    timer = setTimeout(tick, processingPollDelay(now() - started));
  };
  tick();
  return () => {
    stopped = true;
    if (timer !== undefined) clearTimeout(timer);
  };
}
