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

  it("host: intro step shows the recipe and a Next button that calls advanceToRules", () => {
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Layer Cake")).toBeInTheDocument();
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
    fireEvent.click(screen.getByRole("button", { name: "Next: Start" }));
    expect(advanceToCountdownMock).toHaveBeenCalled();
  });

  it("host: countdown step shows the recipe and player avatars", () => {
    storeState.rulesStep = "countdown";
    render(
      <MemoryRouter>
        <GameRulesView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Today you are making")).toBeInTheDocument();
    expect(screen.getAllByText("Layer Cake").length).toBeGreaterThan(0);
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
});
