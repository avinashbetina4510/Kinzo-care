import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { resolveDateRange } from "./dates";

describe("resolveDateRange", () => {
  beforeEach(() => {
    // Fixed "now" so day-boundary math is deterministic: Wed 2026-01-14 15:30 UTC.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-14T15:30:00.000Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("returns unbounded range when no params given", () => {
    const range = resolveDateRange(new URLSearchParams());
    expect(range.from).toBeUndefined();
    expect(range.to).toBeUndefined();
  });

  it("last_7 resolves to start-of-day 6 days ago through now (regression test for the bug this file fixed)", () => {
    // Previously, kpis/route.ts's own copy of this logic had no "last_7"
    // case at all and silently fell through to "all time" — this test
    // pins the correct behavior so that regression can't come back unnoticed.
    const { from, to } = resolveDateRange(new URLSearchParams("range=last_7"));
    expect(from).toBeDefined();
    expect(to).toBeDefined();
    expect(from!.getDate()).toBe(8); // 2026-01-14 minus 6 days
    expect(from!.getHours()).toBe(0);
    expect(to!.getTime()).toBe(new Date("2026-01-14T15:30:00.000Z").getTime());
  });

  it("today resolves from start-of-day to now", () => {
    const { from, to } = resolveDateRange(new URLSearchParams("range=today"));
    expect(from!.getHours()).toBe(0);
    expect(from!.getMinutes()).toBe(0);
    expect(to!.getTime()).toBe(new Date("2026-01-14T15:30:00.000Z").getTime());
  });

  it("yesterday resolves to a full previous calendar day", () => {
    const { from, to } = resolveDateRange(new URLSearchParams("range=yesterday"));
    expect(from!.getDate()).toBe(13);
    expect(to!.getDate()).toBe(13);
    expect(to!.getHours()).toBe(23);
  });

  it("explicit from/to overrides any preset", () => {
    const { from, to } = resolveDateRange(
      new URLSearchParams("range=today&from=2026-01-01&to=2026-01-05")
    );
    expect(from!.toISOString().slice(0, 10)).toBe("2026-01-01");
    expect(to!.toISOString().slice(0, 10)).toBe("2026-01-05");
    expect(to!.getHours()).toBe(23); // end-of-day inclusive
  });

  it("unknown preset falls back to unbounded, not a crash", () => {
    const range = resolveDateRange(new URLSearchParams("range=nonsense"));
    expect(range.from).toBeUndefined();
    expect(range.to).toBeUndefined();
  });
});
