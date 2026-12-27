import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameType, RecipeOption, Role, RulesStep } from "../types/game";

const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => navigateMock };
});

const { advanceToRulesMock, advanceToCountdownMock, storeState } = vi.hoisted(
  () => ({
    advanceToRulesMock: vi.fn(),
    advanceToCountdownMock: vi.fn(),
    storeState: {
      role: "host" as Role | null,
      username: null as string | null,
      gameType: "baking" as GameType | null,
      selectedRecipe: [
        { id: "layer-cake", name: "Layer Cake" },
      ] as RecipeOption[],
      players: ["John"] as string[],
      rulesStep: "intro" as RulesStep,
      gameLive: false,
    },
  }),
);

vi.mock("../store/gameSessionStore", () => ({
  useGameSessionStore: (
    selector: (
      state: typeof storeState & {
        advanceToRules: typeof advanceToRulesMock;
        advanceToCountdown: typeof advanceToCountdownMock;
      },
    ) => unknown,
  ) =>
    selector({
      ...storeState,
      advanceToRules: advanceToRulesMock,
      advanceToCountdown: advanceToCountdownMock,
    }),
}));

import GameRulesView from "./GameRulesView";

describe("GameRulesView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeState.role = "host";
    storeState.username = null;
    storeState.gameType = "baking";
    storeState.selectedRecipe = [{ id: "layer-cake", name: "Layer Cake" }];
    storeState.players = ["John"];
    storeState.rulesStep = "intro";
    storeState.gameLive = false;
  });

  it("host: intro step reveals the Baking Game recipe and a Next button that calls advanceToRules", () => {
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Baking Game")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Layer Cake" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Layer Cake" })).toBeInTheDocument();
    expect(screen.queryByText("?")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next: Rules" }));
    expect(advanceToRulesMock).toHaveBeenCalled();
  });

  it("non-host: intro step shows no Next button", () => {
    storeState.rulesStep = "intro";
    storeState.role = "player";
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole("button", { name: "Next: Rules" }),
    ).not.toBeInTheDocument();
  });

  it("host: rules step lists the core rules and a Next button that calls advanceToCountdown", () => {
    storeState.rulesStep = "rules";
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(
      screen.getByText(/Buy ingredients and tools from the Store/),
    ).toBeInTheDocument();
    expect(screen.getByText("The winner is decided by taste, design, and creativity.")).toBeInTheDocument();
    expect(screen.getByText("Earn points by playing minigames and winning challenges.")).toBeInTheDocument();
    expect(screen.getByText("Buffs and debuffs are off for the final 5 minutes.")).toBeInTheDocument();
    expect(screen.queryByText(/most points/)).not.toBeInTheDocument();
    expect(screen.queryByText(/use correctly/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next: Start" }));
    expect(advanceToCountdownMock).toHaveBeenCalled();
  });

  it("host: countdown step reveals the Baking Game recipe and player avatars", () => {
    storeState.rulesStep = "countdown";
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Baking Game")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Layer Cake" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Layer Cake" })).toBeInTheDocument();
    expect(screen.queryByText("?")).not.toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("non-host: countdown step greets the player by name", () => {
    storeState.rulesStep = "countdown";
    storeState.role = "player";
    storeState.username = "John";
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Get ready, John!")).toBeInTheDocument();
  });

  it("non-host: intro step reveals the Baking Game recipe", () => {
    storeState.role = "player";
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Baking Game")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Layer Cake" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Layer Cake" })).toBeInTheDocument();
    expect(screen.queryByText("?")).not.toBeInTheDocument();
  });

  it("non-host: countdown step reveals the Baking Game recipe", () => {
    storeState.rulesStep = "countdown";
    storeState.role = "player";
    storeState.username = "John";
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Baking Game")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Layer Cake" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Layer Cake" })).toBeInTheDocument();
    expect(screen.queryByText("?")).not.toBeInTheDocument();
  });

  it("non-host: shows one question mark per selected shape in a Design Game", () => {
    storeState.role = "player";
    storeState.gameType = "design";
    storeState.selectedRecipe = [
      { id: "snowman", name: "Snowman" },
      { id: "star", name: "Star" },
      { id: "santa", name: "Santa" },
    ];
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Design Game")).toBeInTheDocument();
    expect(screen.getAllByText("?").length).toBe(3);
    expect(screen.queryByText("Snowman")).not.toBeInTheDocument();
  });

  it("shows a generic, non-revealing description of what's being made per game type", () => {
    storeState.gameType = "design";
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getByText("You'll be decorating cookies!")).toBeInTheDocument();
  });

  it("shows a generic category image matching the game type (not the specific recipe)", () => {
    storeState.gameType = "design";
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    const image = screen.getByRole("img", { name: "You'll be decorating cookies!" });
    expect(image).toHaveAttribute("src", "/challenge-images/cookies.svg");
  });

  it("navigates to /game/play once the countdown ends and the server broadcasts moveToGame", () => {
    storeState.gameLive = true;
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(navigateMock).toHaveBeenCalledWith("/game/play");
  });

  describe("countdown timer", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("counts down from 3 to 1", () => {
      storeState.rulesStep = "countdown";
      render(
        <MemoryRouter>
          <GameRulesView />
        </MemoryRouter>,
      );

      expect(screen.getByText("3")).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByText("2")).toBeInTheDocument();
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getByText("1")).toBeInTheDocument();
    });
  });

  it.each(["intro", "countdown"] as const)("Mixing Game reveals the cocktail on the %s step", (step) => {
    storeState.role = "player";
    storeState.username = "John";
    storeState.gameType = "mixing";
    storeState.selectedRecipe = [{ id: "cosmopolitan", name: "Cosmopolitan" }];
    storeState.rulesStep = step;
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Cosmopolitan" })).toBeInTheDocument();
    expect(screen.getByText("You'll be mixing Cosmopolitan!")).toBeInTheDocument();
    expect(screen.queryByText("?")).not.toBeInTheDocument();
  });

  it("host: Design Game countdown still shows only one ? per shape and no names", () => {
    storeState.gameType = "design";
    storeState.rulesStep = "countdown";
    storeState.selectedRecipe = [
      { id: "snowman", name: "Snowman" },
      { id: "star", name: "Star" },
    ];
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getAllByText("?").length).toBe(2);
    expect(screen.queryByText("Snowman")).not.toBeInTheDocument();
    expect(screen.queryByText("Star")).not.toBeInTheDocument();
  });
});
