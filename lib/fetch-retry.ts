// Client-side fetch with automatic retry on transient failure (network
// error, or a 5xx from the server), used by the connector and family
// tracking pages so a brief blip on a mobile connection does not
// permanently strand someone on an error screen.
//
// A response is returned immediately, without retrying, as soon as it is
// either OK or one of these — all mean "the server answered, the answer is
// final," not "something went briefly wrong":
//   400 bad request, 401 unauthorized, 404 not found, 409 conflict, 410 gone
//
// Returns null only once every retry has been exhausted on a transient
// failure, letting the caller show a real error state at that point.
//
// ponytail: fixed linear backoff, no jitter — fine for a handful of retries
// from one page against one endpoint; would need jitter if this pattern
// ever fanned out to many concurrent callers hitting the same endpoint at
// once (a thundering-herd retry storm).
const PERMANENT_STATUSES = new Set([400, 401, 404, 409, 410]);

export async function fetchWithRetry(
  url: string,
  attempts = 4,
  delayMs = 1000
): Promise<Response | null> {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok || PERMANENT_STATUSES.has(res.status)) return res;
    } catch {
      // network error — treated the same as a transient server error, retry
    }
    if (i < attempts - 1) await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
  }
  return null;
}
