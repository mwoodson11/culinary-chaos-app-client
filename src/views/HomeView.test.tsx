import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import HomeView from "./HomeView";

describe("HomeView", () => {
  it("renders the title and navigation cards", () => {
    render(
      <MemoryRouter>
        <HomeView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Culinary Chaos")).toBeInTheDocument();
    expect(screen.getByText("Choose Game")).toBeInTheDocument();
    expect(screen.getByText("Join Game")).toBeInTheDocument();
  });
});
