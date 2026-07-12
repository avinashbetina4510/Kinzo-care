import { describe, it, expect, afterEach, vi } from "vitest";
import { requireSecret } from "./env";

describe("requireSecret (regression test for the fail-open admin password/session secret bug)", () => {
  const KEY = "TEST_SECRET_VAR";

  afterEach(() => {
    delete process.env[KEY];
    vi.unstubAllEnvs();
  });

  it("returns the dev fallback in development when unset", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(requireSecret(KEY, "dev-fallback")).toBe("dev-fallback");
  });

  it("throws in production when unset, instead of silently using the fallback", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => requireSecret(KEY, "dev-fallback")).toThrow(/must be set in production/);
  });

  it("uses the real env var value when set, in any environment", () => {
    vi.stubEnv("NODE_ENV", "production");
    process.env[KEY] = "a-real-secret";
    expect(requireSecret(KEY, "dev-fallback")).toBe("a-real-secret");
  });
});
