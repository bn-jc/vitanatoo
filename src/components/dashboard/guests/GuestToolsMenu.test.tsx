import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestToolsMenu from "./GuestToolsMenu";

it("works from the keyboard: opens on its first choice, arrows move, Escape goes back to the button", async () => {
  const onExport = vi.fn();
  const user = userEvent.setup();
  render(<GuestToolsMenu hasGuests onImport={vi.fn()} onExport={onExport} onPrintDoorList={vi.fn()} />);
  const button = screen.getByRole("button", { name: "Mais" });

  await user.click(button);
  const items = screen.getAllByRole("menuitem");
  expect(items[0]).toHaveFocus();
  await user.keyboard("{ArrowUp}");
  expect(items[2]).toHaveFocus();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  expect(button).toHaveFocus();

  await user.keyboard("{Enter}{ArrowDown}{Enter}");
  expect(onExport).toHaveBeenCalled();
  expect(button).toHaveFocus();
});
