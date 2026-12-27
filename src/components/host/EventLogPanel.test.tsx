import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { resetHostStore } from "../../test/hostTestUtils";
import { eventCategoryColor } from "../../utils/eventCategoryColor";
import EventLogPanel from "./EventLogPanel";

describe("EventLogPanel", () => {
  beforeEach(() => {
    resetHostStore();
  });

  it("shows an empty state before any activity", () => {
    render(<EventLogPanel />);
    expect(screen.getByText("No activity yet.")).toBeInTheDocument();
  });

  it("lists entries newest first with a category marker per entry", () => {
    resetHostStore({
      eventLog: [
        { id: 1, message: "John bought Flour for 15 points", timestamp: 1, category: "purchase" },
        { id: 2, message: "John used Freeze Player on Mark.", timestamp: 2, category: "debuff" },
      ],
    });
    render(<EventLogPanel />);

    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("John used Freeze Player on Mark.");
    expect(items[1]).toHaveTextContent("John bought Flour for 15 points");
    expect(
      screen.getAllByTestId("event-marker").map((marker) => marker.dataset.category),
    ).toEqual(["debuff", "purchase"]);
  });

  it("lets the keyboard reach the scrolling list", () => {
    render(<EventLogPanel />);
    expect(screen.getByRole("group", { name: "Event log entries" })).toHaveAttribute("tabindex", "0");
  });
});

describe("eventCategoryColor", () => {
  it("gives each known category a distinct color", () => {
    const colors = ["purchase", "buff", "debuff", "host", "system"].map(eventCategoryColor);
    expect(new Set(colors).size).toBe(colors.length);
  });

  it("falls back to a neutral color for categories it does not know", () => {
    expect(eventCategoryColor("minigame")).toBe("grey.500");
  });
});
