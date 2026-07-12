// Fail-closed env var access for security-critical secrets.
//
// In production, a missing secret throws at import time (crashes the boot)
// instead of silently falling back to a hardcoded default — the previous
// behavior meant ADMIN_PASSWORD/SESSION_SECRET defaults (both printed in
// this repo's own docs) would work in production if the env var was ever
// forgotten. In dev, the fallback still applies so `npm run dev` works
// without ceremony.
export function requireSecret(name: string, devFallback: string): string {
  const value = process.env[name];
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      `${name} must be set in production — refusing to start with an insecure default.`
    );
  }
  return devFallback;
}
