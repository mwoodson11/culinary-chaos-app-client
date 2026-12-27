import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import FreezeOverlay from "./FreezeOverlay";

describe("FreezeOverlay", () => {
  it("says what to do and for how long, without naming anyone", () => {
    const now = Date.now();
    const item = { id: "freeze", name: "Freeze Player", category: "debuff" as const, price: 150 };
    render(<FreezeOverlay freeze={{ effect: { item, expiresAt: now + 60_000 }, now }} />);
    expect(screen.getByText("You've been frozen. Keep your hands up!")).toBeInTheDocument();
    expect(screen.getByText(/remaining$/)).toBeInTheDocument();
  });
});
