import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recordServerTime, resetServerClock, serverNow } from "./serverClock";

const MINUTE = 60_000;

describe("serverClock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(10_000_000);
    resetServerClock();
  });
  afterEach(() => vi.useRealTimers());

  it("is this device's time until the server has sent its own", () => {
    expect(serverNow()).toBe(Date.now());
    recordServerTime(undefined);
    expect(serverNow()).toBe(Date.now());
  });

  it.each([
    ["fast", -2 * MINUTE],
    ["slow", 2 * MINUTE],
  ])("follows the server on a device running %s", (_, offset) => {
    recordServerTime(Date.now() + offset);
    vi.advanceTimersByTime(5_000);
    expect(serverNow()).toBe(Date.now() + offset);
  });

  it("isn't moved by one late message", () => {
    recordServerTime(Date.now() - 40);
    recordServerTime(Date.now() - 3_000);
    expect(serverNow()).toBe(Date.now() - 40);
  });

  it.each([
    ["forward", 2 * MINUTE],
    ["back", -2 * MINUTE],
  ])("picks up a device clock put %s within 10 messages", (_, change) => {
    for (let i = 0; i < 10; i++) recordServerTime(Date.now());
    const server = Date.now();
    vi.setSystemTime(server + change);
    for (let i = 0; i < 10; i++) recordServerTime(server);
    expect(serverNow()).toBe(server);
  });
});
