import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SectionToggle from "./SectionToggle";

describe("<SectionToggle />", () => {
  it("renders the icon, title, and description", () => {
    render(
      <SectionToggle icon={<span data-testid="icon" />} title="Music" desc="Background song" enabled={false} onToggle={vi.fn()} />
    );
    expect(screen.getByTestId("icon")).toBeInTheDocument();
    expect(screen.getByText("Music")).toBeInTheDocument();
    expect(screen.getByText("Background song")).toBeInTheDocument();
  });

  it("calls onToggle when the toggle is clicked", async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(<SectionToggle icon={<span />} title="Music" desc="d" enabled={false} onToggle={onToggle} />);
    await user.click(screen.getByRole("button"));
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it("hides children when disabled, even if provided", () => {
    render(
      <SectionToggle icon={<span />} title="Music" desc="d" enabled={false} onToggle={vi.fn()}>
        <div>Child content</div>
      </SectionToggle>
    );
    expect(screen.queryByText("Child content")).not.toBeInTheDocument();
  });

  it("shows children when enabled", () => {
    render(
      <SectionToggle icon={<span />} title="Music" desc="d" enabled onToggle={vi.fn()}>
        <div>Child content</div>
      </SectionToggle>
    );
    expect(screen.getByText("Child content")).toBeInTheDocument();
  });
});
