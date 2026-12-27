import { fireEvent, render as rtlRender, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  ActiveEffect,
  GameType,
  RecipeOption,
  Role,
  StoreItem,
  TimerState,
  ViewingEyeInfo,
} from "../types/game";

const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("../components/host/HostDashboard", () => ({
  default: () => <div>Host dashboard</div>,
}));

vi.mock("../components/minigames/MinigamesTab", () => ({
  default: () => <div>Minigames tab</div>,
}));

vi.mock("../components/challenges/ChallengeTab", () => ({
  default: () => <div>Challenge tab</div>,
}));

function render(ui: ReactElement) {
  // As a wrapper, so a rerender keeps the view mounted.
  return rtlRender(ui, { wrapper: MemoryRouter });
}

const {
  requestTimerStateMock,
  requestPlayerStatusMock,
  requestStoreStateMock,
  clearResumeChallengeMock,
  confirmHandsWashedMock,
  storeState,
} = vi.hoisted(() => ({
  requestTimerStateMock: vi.fn(),
  requestPlayerStatusMock: vi.fn(),
  requestStoreStateMock: vi.fn(),
  clearResumeChallengeMock: vi.fn(),
  confirmHandsWashedMock: vi.fn(),
  storeState: {
    gameid: "1001" as string | null,
    role: "player" as Role | null,
    username: "John" as string | null,
    gameType: "baking" as GameType | null,
    selectedRecipe: [
      { id: "layer-cake", name: "Layer Cake" },
    ] as RecipeOption[],
    points: 100,
    timerState: { timeRemaining: 125, isRunning: true } as TimerState,
    unlocks: { ingredients: [] as string[], designs: [] as string[], icing: false },
    storeQuantities: {} as Record<string, number>,
    players: ["John"] as string[],
    inventory: [] as StoreItem[],
    activeBuffs: {} as Record<string, ActiveEffect>,
    activeDebuffs: {} as Record<string, ActiveEffect>,
    lastGameEvent: null as { message: string; id: number } | null,
    viewingEyeInfo: null as ViewingEyeInfo | null,
    resumeChallenge: false,
    gameEnded: false,
    timeUp: false,
    storeConfig: {},
    customItems: [],
    challenge: null as { status: string; participants: string[] } | null,
  },
}));

vi.mock("../store/gameSessionStore", () => ({
  useGameSessionStore: (
    selector: (
      state: typeof storeState & {
        requestTimerState: typeof requestTimerStateMock;
        requestPlayerStatus: typeof requestPlayerStatusMock;
        requestStoreState: typeof requestStoreStateMock;
        clearResumeChallenge: typeof clearResumeChallengeMock;
        confirmHandsWashed: typeof clearResumeChallengeMock;
        purchaseItem: () => void;
        useItem: () => void;
        applyDebuff: () => void;
      },
    ) => unknown,
  ) =>
    selector({
      ...storeState,
      requestTimerState: requestTimerStateMock,
      requestPlayerStatus: requestPlayerStatusMock,
      requestStoreState: requestStoreStateMock,
      clearResumeChallenge: clearResumeChallengeMock,
      confirmHandsWashed: confirmHandsWashedMock,
      purchaseItem: vi.fn(),
      useItem: vi.fn(),
      applyDebuff: vi.fn(),
    }),
}));

import GamePlayView from "./GamePlayView";

describe("GamePlayView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeState.gameid = "1001";
    storeState.role = "player";
    storeState.username = "John";
    storeState.gameType = "baking";
    storeState.selectedRecipe = [{ id: "layer-cake", name: "Layer Cake" }];
    storeState.points = 100;
    storeState.timerState = { timeRemaining: 125, isRunning: true };
    storeState.unlocks = { ingredients: [], designs: [], icing: false };
    storeState.storeQuantities = {};
    storeState.players = ["John"];
    storeState.inventory = [];
    storeState.activeBuffs = {};
    storeState.activeDebuffs = {};
    storeState.lastGameEvent = null;
    storeState.viewingEyeInfo = null;
    storeState.resumeChallenge = false;
    storeState.gameEnded = false;
    storeState.timeUp = false;
    storeState.challenge = null;
  });

  it("player: the Challenge tab shows a badge while an open challenge hasn't been joined", () => {
    storeState.challenge = { status: "open", participants: [] };
    const { rerender } = render(<GamePlayView />);
    expect(screen.getByLabelText("New challenge")).toBeInTheDocument();

    storeState.challenge = { status: "open", participants: ["John"] };
    rerender(<GamePlayView />);
    expect(screen.queryByLabelText("New challenge")).not.toBeInTheDocument();
  });

  it("player: opens the Challenge tab when a rejoin asks, before or after mounting", () => {
    storeState.resumeChallenge = true;
    const { unmount } = render(<GamePlayView />);
    expect(screen.getByText("Challenge tab")).toBeInTheDocument();
    expect(clearResumeChallengeMock).toHaveBeenCalled();
    unmount();

    storeState.resumeChallenge = false;
    const { rerender } = render(<GamePlayView />);
    expect(screen.queryByText("Challenge tab")).not.toBeInTheDocument();
    storeState.resumeChallenge = true;
    rerender(<GamePlayView />);
    expect(screen.getByText("Challenge tab")).toBeInTheDocument();

    storeState.resumeChallenge = false;
    rerender(<GamePlayView />);
    fireEvent.click(screen.getByRole("button", { name: /^Games/ }));
    expect(screen.queryByText("Challenge tab")).not.toBeInTheDocument();
  });

  it("player: time's up overlays the current tab and leaves it in place when cleared", () => {
    const { rerender } = render(<GamePlayView />);
    fireEvent.click(screen.getByRole("button", { name: "Store" }));

    storeState.timeUp = true;
    rerender(<GamePlayView />);
    expect(screen.getByText("Waiting for the host…")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Store" })).toBeInTheDocument();

    storeState.timeUp = false;
    rerender(<GamePlayView />);
    expect(screen.queryByText("Waiting for the host…")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Store" })).toBeInTheDocument();
  });

  it("waits for the game id (rejoin in flight) before syncing, then syncs", () => {
    storeState.gameid = null;
    const { rerender } = render(<GamePlayView />);
    expect(requestTimerStateMock).not.toHaveBeenCalled();

    storeState.gameid = "1001";
    rerender(<GamePlayView />);
    expect(requestTimerStateMock).toHaveBeenCalled();
    expect(requestPlayerStatusMock).toHaveBeenCalled();
  });

  it("requests timer state and player status on mount", () => {
    render(<GamePlayView />);

    expect(requestTimerStateMock).toHaveBeenCalled();
    expect(requestPlayerStatusMock).toHaveBeenCalled();
  });

  it("player: shows the top bar with name, points, and formatted timer", () => {
    render(<GamePlayView />);

    expect(screen.getByText("John")).toBeInTheDocument();
    expect(screen.getByText("100 pts")).toBeInTheDocument();
    expect(screen.getByText("2:05")).toBeInTheDocument();
  });

  it("player: shows Recipe, Store, Games, Challenge tabs but not Designs for a Baking Game", () => {
    render(<GamePlayView />);

    expect(screen.getByRole("button", { name: "Recipe" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Store" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Games" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Challenge" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Designs" }),
    ).not.toBeInTheDocument();
  });

  it("player: shows the Designs tab for a Design Game", () => {
    storeState.gameType = "design";
    render(<GamePlayView />);

    expect(screen.getByRole("button", { name: "Designs" })).toBeInTheDocument();
  });

  it("player: switching tabs shows the corresponding placeholder content", () => {
    render(<GamePlayView />);

    expect(screen.getAllByText("Layer Cake").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Store" }));
    expect(screen.getByRole("heading", { name: "Store" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Games" }));
    expect(screen.getByText("Minigames tab")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Challenge" }));
    expect(screen.getByText("Challenge tab")).toBeInTheDocument();
  });

  it("host: renders the host dashboard instead of the player tabs", () => {
    storeState.role = "host";
    storeState.username = null;
    render(<GamePlayView />);

    expect(screen.getByText("Host dashboard")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Recipe" })).not.toBeInTheDocument();
  });

  it("player: never renders the host dashboard", () => {
    render(<GamePlayView />);

    expect(screen.queryByText("Host dashboard")).not.toBeInTheDocument();
  });

  it.each(["player", "host"] as const)("%s: navigates to the results route once the game ends", (role) => {
    storeState.role = role;
    storeState.gameEnded = true;
    render(<GamePlayView />);

    expect(navigateMock).toHaveBeenCalledWith("/game/results");
  });

  it("does not navigate while the game is still running", () => {
    render(<GamePlayView />);

    expect(navigateMock).not.toHaveBeenCalled();
  });

  it("names the inventory button with how many items are held", () => {
    const whisk: StoreItem = { id: "whisk", name: "Whisk", category: "tool", price: 15 };
    const { unmount } = render(<GamePlayView />);
    expect(screen.getByRole("button", { name: "Inventory, 0 items" })).toBeInTheDocument();
    unmount();
    storeState.inventory = [whisk];
    render(<GamePlayView />);
    expect(screen.getByRole("button", { name: "Inventory, 1 item" })).toBeInTheDocument();
  });

  it.each([
    ["Freeze", "Hands up!", () => {
      const item: StoreItem = { id: "freeze", name: "Freeze Player", category: "debuff", price: 150 };
      storeState.activeDebuffs = { freeze: { item, expiresAt: Date.now() + 60_000 } };
    }, () => { storeState.activeDebuffs = {}; }],
    ["Time's up", "Time's up!", () => { storeState.timeUp = true; }, () => { storeState.timeUp = false; }],
  ])("%s blocks what's behind it, closes the inventory, and gives the same tab back", async (_name, heading, start, end) => {
    const tabButton = () => screen.getByText("Games").closest("button") as HTMLElement;
    const { rerender } = render(<GamePlayView />);
    fireEvent.click(tabButton());
    fireEvent.click(screen.getByRole("button", { name: /^Inventory/ }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(tabButton().closest("[inert]")).toBeNull();

    start();
    rerender(<GamePlayView />);
    expect(tabButton().closest("[inert]")).not.toBeNull();
    expect(screen.getByText(heading).closest("[inert]")).toBeNull();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    end();
    rerender(<GamePlayView />);
    expect(screen.queryByText(heading)).not.toBeInTheDocument();
    expect(tabButton().closest("[inert]")).toBeNull();
    expect(screen.getByText("Minigames tab")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  describe("Dirty Hands", () => {
    const debuff = (id: string, expiresAt: number | null): ActiveEffect => ({
      item: { id, name: id, category: "debuff", price: 150 },
      expiresAt,
    });
    const washed = () => screen.queryByRole("button", { name: "I've washed my hands" });

    afterEach(() => {
      storeState.activeDebuffs = {};
    });

    it("blocks the game, closes the inventory, and its button confirms", async () => {
      const { rerender } = render(<GamePlayView />);
      fireEvent.click(screen.getByRole("button", { name: /^Inventory/ }));
      storeState.activeDebuffs = { "dirty-hands": debuff("dirty-hands", null) };
      rerender(<GamePlayView />);
      expect(await screen.findByRole("dialog", { name: "Dirty hands!" })).toBeInTheDocument();
      expect(screen.getByText("Go wash your hands with soap and water, then show the host.")).toBeInTheDocument();
      expect(screen.getByText("Games").closest("[inert]")).not.toBeNull();
      await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(1));

      const button = washed() as HTMLElement;
      expect(button.closest("[inert]")).toBeNull();
      fireEvent.click(button);
      expect(confirmHandsWashedMock).toHaveBeenCalledTimes(1);
      storeState.activeDebuffs = {};
      rerender(<GamePlayView />);
      expect(washed()).not.toBeInTheDocument();
      expect(screen.getByText("Games").closest("[inert]")).toBeNull();
    });

    it("waits for Freeze to end", () => {
      storeState.activeDebuffs = {
        "dirty-hands": debuff("dirty-hands", null),
        freeze: debuff("freeze", Date.now() + 60_000),
      };
      const { rerender } = render(<GamePlayView />);
      expect(screen.getByText("Hands up!")).toBeInTheDocument();
      expect(washed()).not.toBeInTheDocument();
      storeState.activeDebuffs = { "dirty-hands": debuff("dirty-hands", null) };
      rerender(<GamePlayView />);
      expect(washed()).toBeInTheDocument();
    });
  });
});
