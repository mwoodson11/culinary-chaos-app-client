import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { socket } from "../../socket";
import { resetHostStore } from "../../test/hostTestUtils";
import HostStoreTab from "./HostStoreTab";

describe("HostStoreTab", () => {
  beforeEach(() => {
    resetHostStore();
  });

  it("lists the selected recipe's ingredients and the game type's tools with prices and toggles", () => {
    render(<HostStoreTab />);

    expect(screen.getByText("Ingredients")).toBeInTheDocument();
    expect(screen.getByText("Tools")).toBeInTheDocument();
    expect(screen.getByText("Rolling Pin")).toBeInTheDocument();
    expect(screen.getByLabelText("Price for Rolling Pin")).toHaveValue("15");
    expect(screen.getByLabelText("Enable Rolling Pin")).toBeChecked();
    expect(screen.queryByText("Cocktail Shaker")).not.toBeInTheDocument();
  });

  it("reflects the server's config for enabled state and price", () => {
    resetHostStore({ storeConfig: { "rolling-pin": { enabled: false, price: 80 } } });
    render(<HostStoreTab />);

    expect(screen.getByLabelText("Price for Rolling Pin")).toHaveValue("80");
    expect(screen.getByLabelText("Enable Rolling Pin")).not.toBeChecked();
  });

  it("toggling an item emits updateStoreConfig with the new enabled state", () => {
    render(<HostStoreTab />);

    fireEvent.click(screen.getByLabelText("Enable Rolling Pin"));

    expect(socket.emit).toHaveBeenCalledWith("updateStoreConfig", {
      gameid: "1001",
      itemId: "rolling-pin",
      itemName: "Rolling Pin",
      enabled: false,
    });
  });

  it("turns buffs and debuffs on and off, with prices that can't be edited", () => {
    resetHostStore({ storeConfig: { "steal-points": { enabled: false } } });
    render(<HostStoreTab />);
    expect(screen.getByLabelText("Enable Steal Points")).not.toBeChecked();
    expect(screen.queryByLabelText("Price for Steal Points")).not.toBeInTheDocument();
    for (const name of ["Haggler", "Dirty Hands"]) expect(screen.getByLabelText(`Enable ${name}`)).toBeChecked();

    fireEvent.click(screen.getByLabelText("Enable Dirty Hands"));
    expect(socket.emit).toHaveBeenCalledWith("updateStoreConfig", {
      gameid: "1001",
      itemId: "dirty-hands",
      itemName: "Dirty Hands",
      enabled: false,
    });
  });

  it("commits a valid price on blur", () => {
    render(<HostStoreTab />);
    const input = screen.getByLabelText("Price for Rolling Pin");

    fireEvent.change(input, { target: { value: "120" } });
    fireEvent.blur(input);

    expect(socket.emit).toHaveBeenCalledWith("updateStoreConfig", {
      gameid: "1001",
      itemId: "rolling-pin",
      itemName: "Rolling Pin",
      price: 120,
    });
  });

  it.each(["-1", "2.5", "", "10000", "abc"])("marks price %j invalid and sends nothing", (value) => {
    render(<HostStoreTab />);
    const input = screen.getByLabelText("Price for Rolling Pin");

    fireEvent.change(input, { target: { value } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(socket.emit).not.toHaveBeenCalled();
  });

  it("does not emit when the committed price is unchanged", () => {
    render(<HostStoreTab />);
    const input = screen.getByLabelText("Price for Rolling Pin");

    fireEvent.change(input, { target: { value: "15" } });
    fireEvent.blur(input);

    expect(socket.emit).not.toHaveBeenCalled();
  });
});
