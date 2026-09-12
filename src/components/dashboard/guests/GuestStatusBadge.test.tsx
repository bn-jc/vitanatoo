import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GuestStatusBadge, { getStatusConfig } from "./GuestStatusBadge";

describe("getStatusConfig", () => {
  it("returns the confirmed config for CONFIRMED", () => {
    expect(getStatusConfig("CONFIRMED").label).toBe("Confirmado");
  });

  it("returns the declined config for DECLINED", () => {
    expect(getStatusConfig("DECLINED").label).toBe("Recusado");
  });

  it("falls back to the pending config for any other status", () => {
    expect(getStatusConfig("PENDING").label).toBe("Pendente");
    expect(getStatusConfig("anything-else").label).toBe("Pendente");
  });
});

describe("<GuestStatusBadge />", () => {
  it("renders the label for the given status", () => {
    render(<GuestStatusBadge status="CONFIRMED" onClick={() => {}} />);
    expect(screen.getByText("Confirmado")).toBeInTheDocument();
  });

  it("calls onClick when clicked", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<GuestStatusBadge status="PENDING" onClick={onClick} />);
    await user.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders without crashing in compact mode", () => {
    render(<GuestStatusBadge status="DECLINED" onClick={() => {}} compact />);
    expect(screen.getByText("Recusado")).toBeInTheDocument();
  });
});
