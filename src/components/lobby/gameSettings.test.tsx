import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { socket } from "../../socket";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { Challenge, ChallengeFormOptions } from "../../types/game";
import ChallengeTab from "../challenges/ChallengeTab";
import GameSettingsDialog from "./GameSettingsDialog";
import { automationSummary } from "./scheduleDraft";

const OPTIONS: ChallengeFormOptions = {
  defaultPointsReward: 100,
  maxPointsReward: 9999,
  maxNameLength: 60,
  maxDescriptionLength: 140,
  minParticipants: { standard: 2, inPerson: 1 },
  maxScheduledChallenges: 10,
  joinWindowMs: 30_000,
  games: [
    { id: "alphabet", name: "Type the Alphabet" },
    { id: "quickMaths", name: "Quick Maths" },
    { id: "reflex", name: "Reflex Test" },
    { id: "colorScheme", name: "Color Scheme" },
  ],
};

function setup(state: Partial<ReturnType<typeof useGameSessionStore.getState>> = {}) {
  useGameSessionStore.getState().leaveGame();
  useGameSessionStore.setState({
    gameid: "1001",
    role: "host",
    username: null,
    selectedRecipe: [{ id: "layer-cake", name: "Layer Cake" }],
    gameType: "baking",
    gameSettings: { gameTimeMinutes: 15, startingPoints: 100 },
    challengeFormOptions: OPTIONS,
    ...state,
  });
  vi.clearAllMocks();
}

function choose(label: string, option: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
  fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: option }));
}

const lastLobbySync = () =>
  vi.mocked(socket.emit).mock.calls.filter(([event]) => event === "updateLobbySelection").at(-1)?.[1];

describe("Game settings dialog — automated challenges", () => {
  beforeEach(() => setup());

  it("says a game of 5 minutes or less has no buffs or debuffs", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    const time = screen.getByLabelText("Game time (minutes)");
    const note = /this game won't have any/;
    expect(screen.queryByText(note)).not.toBeInTheDocument();
    fireEvent.change(time, { target: { value: "5" } });
    expect(screen.getByText(note)).toBeInTheDocument();
    fireEvent.change(time, { target: { value: "6" } });
    expect(screen.queryByText(note)).not.toBeInTheDocument();
  });

  it("requests the form options when it opens", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    expect(socket.emit).toHaveBeenCalledWith("requestChallengeState", { gameid: "1001" });
  });

  it("builds a schedule and saves it, sorted, with the settings", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    fireEvent.click(screen.getByRole("switch", { name: "Automated challenges" }));
    fireEvent.change(screen.getByLabelText("Challenge 1: Minute"), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "Add challenge" }));
    fireEvent.change(screen.getByLabelText("Challenge 2: Minute"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("Challenge 2: Points amount"), { target: { value: "250" } });
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));

    expect(lastLobbySync()).toMatchObject({
      gameSettings: {
        gameTimeMinutes: 15,
        startingPoints: 100,
        automatedChallenges: {
          enabled: true,
          mode: "time",
          schedule: [
            { at: 5, game: "alphabet", reward: { kind: "points", amount: 250 } },
            { at: 10, game: "alphabet", reward: { kind: "points", amount: 100 } },
          ],
        },
      },
    });
  });

  it("saves each row's chosen game", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    fireEvent.click(screen.getByRole("switch", { name: "Automated challenges" }));
    fireEvent.change(screen.getByLabelText("Challenge 1: Minute"), { target: { value: "3" } });
    choose("Challenge 1: Game", "Quick Maths");
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
    expect(lastLobbySync()).toMatchObject({
      gameSettings: { automatedChallenges: { schedule: [{ at: 3, game: "quickMaths" }] } },
    });
  });

  it("saves a debuff reward for a row", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    fireEvent.click(screen.getByRole("switch", { name: "Automated challenges" }));
    fireEvent.change(screen.getByLabelText("Challenge 1: Minute"), { target: { value: "3" } });
    choose("Challenge 1: Reward type", "Debuff (everyone else)");
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
    expect(lastLobbySync()).toMatchObject({
      gameSettings: { automatedChallenges: { schedule: [{ at: 3, reward: { kind: "debuff", id: "freeze" } }] } },
    });
  });

  it("switches the threshold label for purchases mode", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    fireEvent.click(screen.getByRole("switch", { name: "Automated challenges" }));
    fireEvent.click(screen.getByRole("radio", { name: "Purchases" }));
    expect(screen.getByLabelText("Challenge 1: After purchases")).toBeInTheDocument();
  });

  it("an invalid threshold blocks Save", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    fireEvent.click(screen.getByRole("switch", { name: "Automated challenges" }));
    fireEvent.change(screen.getByLabelText("Challenge 1: Minute"), { target: { value: "2.5" } });
    expect(screen.getByText("Use a whole number of 1 or more")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save settings" })).toBeDisabled();
  });

  it("hints when a minute is past the game time", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    fireEvent.click(screen.getByRole("switch", { name: "Automated challenges" }));
    fireEvent.change(screen.getByLabelText("Challenge 1: Minute"), { target: { value: "20" } });
    expect(screen.getByText("Past the game time; fires only if time is added")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save settings" })).toBeEnabled();
  });

  it("Reset to defaults turns automation off and clears the schedule", () => {
    setup({
      gameSettings: {
        gameTimeMinutes: 30,
        startingPoints: 500,
        automatedChallenges: {
          enabled: true,
          mode: "purchases",
          schedule: [{ at: 4, game: "reflex", reward: { kind: "points", amount: 50 } }],
        },
      },
    });
    render(<GameSettingsDialog open onClose={() => {}} />);
    expect(screen.getByLabelText("Challenge 1: After purchases")).toHaveValue("4");
    fireEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));
    expect(screen.queryByLabelText("Challenge 1: After purchases")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
    expect(lastLobbySync()).toMatchObject({
      gameSettings: {
        gameTimeMinutes: 20,
        startingPoints: 100,
        automatedChallenges: { enabled: false, schedule: [] },
      },
    });
  });

  it("requires whole-number basic settings", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("Starting points"), { target: { value: "150.5" } });
    expect(screen.getByRole("button", { name: "Save settings" })).toBeDisabled();
  });

  it("summarizes the schedule for players", () => {
    expect(automationSummary(undefined)).toBe("Off");
    expect(
      automationSummary({
        enabled: true,
        mode: "time",
        schedule: [
          { at: 1, game: "alphabet", reward: { kind: "points", amount: 1 } },
          { at: 2, game: "reflex", reward: { kind: "points", amount: 1 } },
          { at: 3, game: "quickMaths", reward: { kind: "points", amount: 1 } },
        ],
      }),
    ).toBe("On, 3 scheduled");
  });
});

describe("Game settings dialog — store items", () => {
  beforeEach(() => setup());

  const openGroup = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

  it("shows each group's item count", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    expect(screen.getByRole("button", { name: /Tools.*11 items/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Custom Items.*0 items/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ingredients.*[0-9]+ items/ })).toBeInTheDocument();
  });

  it("saves a disabled tool and a repriced ingredient, and nothing for untouched items", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    openGroup(/Tools/);
    fireEvent.click(screen.getByRole("switch", { name: "Large Bowl available" }));
    openGroup(/Ingredients/);
    fireEvent.change(screen.getByLabelText("Flour price"), { target: { value: "25" } });
    fireEvent.change(screen.getByLabelText("Sugar price"), { target: { value: "15" } });
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
    expect(lastLobbySync()).toMatchObject({
      gameSettings: { storeConfig: { "large-bowl": { enabled: false }, flour: { price: 25 } }, customItems: [] },
    });
    expect((lastLobbySync() as { gameSettings: { storeConfig: object } }).gameSettings.storeConfig).not.toHaveProperty("sugar");
  });

  it("turns buffs and debuffs off, without a price to edit, and Reset turns them back on", () => {
    const { unmount } = render(<GameSettingsDialog open onClose={() => {}} />);
    openGroup(/^Buffs/);
    openGroup(/^Debuffs/);
    expect(screen.queryByLabelText("Freeze Player price")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: "Haggler available" }));
    fireEvent.click(screen.getByRole("switch", { name: "Dirty Hands available" }));
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
    const storeConfig = { haggler: { enabled: false }, "dirty-hands": { enabled: false } };
    expect((lastLobbySync() as { gameSettings: { storeConfig: object } }).gameSettings.storeConfig).toEqual(storeConfig);
    unmount();

    render(<GameSettingsDialog open onClose={() => {}} />);
    openGroup(/^Debuffs/);
    expect(screen.getByRole("switch", { name: "Dirty Hands available" })).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
    expect((lastLobbySync() as { gameSettings: { storeConfig: object } }).gameSettings.storeConfig).toEqual({});
  });

  it("an invalid price blocks Save", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    openGroup(/Tools/);
    fireEvent.change(screen.getByLabelText("Whisk price"), { target: { value: "-3" } });
    expect(screen.getByRole("button", { name: "Save settings" })).toBeDisabled();
  });

  it("adds a custom item and saves it", () => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    openGroup(/Custom Items/);
    fireEvent.click(screen.getByRole("button", { name: "Add item" }));
    expect(screen.getByRole("button", { name: "Save settings" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Custom item 1: Name"), { target: { value: " Taste-test pass " } });
    fireEvent.change(screen.getByLabelText("Custom item 1: What the holder gets"), { target: { value: "Taste a batter" } });
    fireEvent.change(screen.getByLabelText("Custom item 1: Price"), { target: { value: "40" } });
    fireEvent.change(screen.getByLabelText("Custom item 1: Quantity"), { target: { value: "3" } });
    expect(screen.getByLabelText("Custom item 1: Limit per player")).toHaveValue("1");
    fireEvent.change(screen.getByLabelText("Custom item 1: Limit per player"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
    const saved = lastLobbySync() as { gameSettings: { customItems: { id: string }[] } };
    expect(saved.gameSettings.customItems).toEqual([
      expect.objectContaining({ name: "Taste-test pass", description: "Taste a batter", price: 40, stock: 3, limit: 2 }),
    ]);
    expect(saved.gameSettings.customItems[0].id).toMatch(/^custom-[a-z0-9-]+$/);
  });

  it.each(["Quantity", "Limit per player"])("an invalid custom %s blocks Save", (field) => {
    render(<GameSettingsDialog open onClose={() => {}} />);
    openGroup(/Custom Items/);
    fireEvent.click(screen.getByRole("button", { name: "Add item" }));
    fireEvent.change(screen.getByLabelText("Custom item 1: Name"), { target: { value: "Pass" } });
    fireEvent.change(screen.getByLabelText(`Custom item 1: ${field}`), { target: { value: "0" } });
    expect(screen.getByText("1 to 99")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save settings" })).toBeDisabled();
  });

  it("Reset to defaults clears store overrides and custom items", () => {
    setup({
      gameSettings: {
        gameTimeMinutes: 15,
        startingPoints: 100,
        storeConfig: { whisk: { enabled: false } },
        customItems: [{ id: "custom-1", name: "Pass", description: "", price: 10, stock: 2, limit: 1 }],
      },
    });
    render(<GameSettingsDialog open onClose={() => {}} />);
    expect(screen.getByRole("button", { name: /Custom Items.*1 item/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));
    fireEvent.click(screen.getByRole("button", { name: "Save settings" }));
    expect(lastLobbySync()).toMatchObject({ gameSettings: { storeConfig: {}, customItems: [] } });
  });
});

describe("automated challenge countdown", () => {
  // Always restore real time, even if an assertion fails, so fake time can't
  // leak into other tests.
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows Starts in m:ss on the player's card", () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    vi.setSystemTime(1_000_000);
    const challenge: Challenge = {
      id: "c1",
      type: "standard",
      game: "quickMaths",
      name: "Quick Maths Challenge",
      description: "Solve fast",
      reward: { kind: "points", amount: 100 },
      status: "open",
      participants: [],
      progress: {},
      winners: [],
      createdAt: 0,
      automated: true,
      autoStartsAt: 1_025_000,
    };
    setup({ role: "player", username: "Mark", challenge });
    render(<ChallengeTab />);
    expect(screen.getByText("Starts in 0:25")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(screen.getByText("Starts in 0:20")).toBeInTheDocument();
  });
});
