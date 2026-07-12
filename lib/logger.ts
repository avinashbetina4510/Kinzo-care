// Minimal structured logger. Docker captures stdout/stderr, so JSON lines
// are enough here — view with `docker compose logs -f app`.

type Level = "info" | "warn" | "error";

function write(level: Level, scope: string, message: string, extra?: Record<string, unknown>) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    scope,
    message,
    ...(extra ?? {}),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const log = {
  info:  (scope: string, message: string, extra?: Record<string, unknown>) => write("info", scope, message, extra),
  warn:  (scope: string, message: string, extra?: Record<string, unknown>) => write("warn", scope, message, extra),
  error: (scope: string, message: string, err?: unknown, extra?: Record<string, unknown>) =>
    write("error", scope, message, {
      ...(extra ?? {}),
      error: err instanceof Error ? `${err.name}: ${err.message}` : err != null ? String(err) : undefined,
    }),
};
