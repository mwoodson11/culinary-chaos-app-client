import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameSettings, GameType, RecipeOption, Role } from "../types/game";

const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));

vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => navigateMock };
});

const {
  updateRecipeSelectionMock,
  updateGameSettingsMock,
  leaveGameMock,
  startGameMock,
  storeState,
} = vi.hoisted(() => ({
  updateRecipeSelectionMock: vi.fn(),
  updateGameSettingsMock: vi.fn(),
  leaveGameMock: vi.fn(),
  startGameMock: vi.fn(),
  storeState: {
    gameid: "1001" as string | null,
    gameType: "baking" as GameType | null,
    username: null as string | null,
    role: "host" as Role | null,
    players: ["John", "Mark"] as string[],
    selectedRecipe: [] as RecipeOption[],
    recipeCount: 0,
    gameSettings: { gameTimeMinutes: 20, startingPoints: 100 } as GameSettings,
    gameStarted: false,
  },
}));

vi.mock("../store/gameSessionStore", () => ({
  useGameSessionStore: (
    selector: (
      state: typeof storeState & {
        updateRecipeSelection: typeof updateRecipeSelectionMock;
        updateGameSettings: typeof updateGameSettingsMock;
        leaveGame: typeof leaveGameMock;
        startGame: typeof startGameMock;
        requestChallengeState: () => void;
        challengeFormOptions: null;
      },
    ) => unknown,
  ) =>
    selector({
      ...storeState,
      updateRecipeSelection: updateRecipeSelectionMock,
      updateGameSettings: updateGameSettingsMock,
      leaveGame: leaveGameMock,
      startGame: startGameMock,
      requestChallengeState: () => {},
      challengeFormOptions: null,
    }),
}));

import LobbyView from "./LobbyView";

describe("LobbyView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeState.gameid = "1001";
    storeState.gameType = "baking";
    storeState.username = null;
    storeState.role = "host";
    storeState.players = ["John", "Mark"];
    storeState.selectedRecipe = [];
    storeState.recipeCount = 0;
    storeState.gameSettings = { gameTimeMinutes: 20, startingPoints: 100 };
    storeState.gameStarted = false;
  });

  it("shows the room code and player list", () => {
    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    expect(screen.getByText("1001")).toBeInTheDocument();
    expect(screen.getByText("John")).toBeInTheDocument();
  });

  it("host: selecting a recipe calls updateRecipeSelection and Start game stays disabled until then", () => {
    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "Start game" })).toBeDisabled();

    fireEvent.click(screen.getByText("Layer Cake"));

    expect(updateRecipeSelectionMock).toHaveBeenCalledWith([
      { id: "layer-cake", name: "Layer Cake" },
    ]);
  });

  it("host: selecting a different recipe switches the selection in single-select mode", () => {
    storeState.selectedRecipe = [{ id: "layer-cake", name: "Layer Cake" }];
    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText("Cheesecake"));

    expect(updateRecipeSelectionMock).toHaveBeenCalledWith([
      { id: "cheesecake", name: "Cheesecake" },
    ]);
  });

  it("host: Start game calls startGame once a recipe is selected", () => {
    storeState.selectedRecipe = [{ id: "layer-cake", name: "Layer Cake" }];
    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Start game" }));
    expect(startGameMock).toHaveBeenCalled();
  });

  it("host: Start game stays disabled with fewer than 2 players even once a recipe is selected", () => {
    storeState.players = ["John"];
    storeState.selectedRecipe = [{ id: "layer-cake", name: "Layer Cake" }];
    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "Start game" })).toBeDisabled();
    expect(
      screen.getByText("Waiting for at least 2 players to join..."),
    ).toBeInTheDocument();
  });

  it("host: Start game enables once a second player joins", () => {
    storeState.players = ["John", "Mark"];
    storeState.selectedRecipe = [{ id: "layer-cake", name: "Layer Cake" }];
    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "Start game" })).toBeEnabled();
    expect(
      screen.queryByText("Waiting for at least 2 players to join..."),
    ).not.toBeInTheDocument();
  });

  it("host: editing settings calls updateGameSettings", () => {
    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Game time (minutes)"), {
      target: { value: "15" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));

    expect(updateGameSettingsMock).toHaveBeenCalledWith({
      gameTimeMinutes: 15,
      startingPoints: 100,
      automatedChallenges: { enabled: false, mode: "time", schedule: [] },
      storeConfig: {},
      customItems: [],
    });
  });

  it("non-host: never sees the recipe name, only that one was picked, and has no host controls", () => {
    storeState.role = "player";
    storeState.username = "John";
    // Even if a name somehow reached the client, the player lobby must not render it.
    storeState.selectedRecipe = [{ id: "layer-cake", name: "Layer Cake" }];
    storeState.recipeCount = 1;

    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("The host has picked a recipe — revealed when the game starts"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Layer Cake")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.getByText("Automated challenges")).toBeInTheDocument();
    expect(screen.getByText("Off")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Start game" }),
    ).not.toBeInTheDocument();
  });

  it("non-host: the settings summary shows how many custom items there are", () => {
    storeState.role = "player";
    storeState.username = "John";
    storeState.gameSettings = {
      gameTimeMinutes: 20,
      startingPoints: 100,
      customItems: [{ id: "custom-1", name: "Pass", description: "", price: 10, stock: 2, limit: 1 }],
    };

    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Custom items")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("non-host: Leave game calls leaveGame and navigates home", () => {
    storeState.role = "player";
    storeState.username = "John";

    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Leave game" }));

    expect(leaveGameMock).toHaveBeenCalled();
    expect(navigateMock).toHaveBeenCalledWith("/");
  });

  it("navigates to /game/rules once the host starts the game", () => {
    storeState.gameStarted = true;

    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    expect(navigateMock).toHaveBeenCalledWith("/game/rules");
  });

  it("non-host: shows how many recipes were picked, not which", () => {
    storeState.role = "player";
    storeState.username = "John";
    storeState.gameType = "design";
    storeState.recipeCount = 3;

    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("The host has picked 3 recipes — revealed when the game starts"),
    ).toBeInTheDocument();
  });

  it("non-host: waits for the host when nothing is picked", () => {
    storeState.role = "player";
    storeState.username = "John";

    render(
      <MemoryRouter>
        <LobbyView />
      </MemoryRouter>,
    );

    expect(screen.getByText("Waiting for the host to select a recipe...")).toBeInTheDocument();
  });
});
