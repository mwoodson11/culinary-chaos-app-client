import { afterEach, describe, expect, it, vi } from "vitest";
import { clearStoredSession, readStoredSession, writeStoredSession } from "./storedSession";

describe("storedSession", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.sessionStorage.clear();
  });

  it("round-trips a session", () => {
    writeStoredSession({ gameid: "1234", token: "abc", role: "player" });
    expect(readStoredSession()).toEqual({ gameid: "1234", token: "abc", role: "player" });
  });

  it("clears the session", () => {
    writeStoredSession({ gameid: "1234", token: "abc", role: "host" });
    clearStoredSession();
    expect(readStoredSession()).toBeNull();
  });

  it("ignores malformed data", () => {
    window.sessionStorage.setItem("culinary-chaos:session", "{not json");
    expect(readStoredSession()).toBeNull();
    window.sessionStorage.setItem("culinary-chaos:session", JSON.stringify({ gameid: 1 }));
    expect(readStoredSession()).toBeNull();
  });

  it("treats storage that throws as no session, without crashing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(() => writeStoredSession({ gameid: "1", token: "t", role: "player" })).not.toThrow();
    expect(readStoredSession()).toBeNull();
    expect(() => clearStoredSession()).not.toThrow();
  });
});
