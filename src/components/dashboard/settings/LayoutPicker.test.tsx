import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import LayoutPicker from "./LayoutPicker";

describe("<LayoutPicker />", () => {
  it("selects 'Do modelo' when the invitation has no explicit layout (legacy 'centered')", () => {
    render(<LayoutPicker value="centered" templateLayout="card" onChange={() => {}} primaryColor="#B8452A" />);
    expect(screen.getByRole("radio", { name: /Do modelo/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(/\(Cartão\)/)).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /^Cartão/ })).toHaveAttribute("aria-checked", "false");
  });

  it("selects an explicit layout and reports changes", () => {
    const onChange = vi.fn();
    render(<LayoutPicker value="editorial" templateLayout="classic" onChange={onChange} primaryColor="#B8452A" />);
    expect(screen.getByRole("radio", { name: /^Editorial/ })).toHaveAttribute("aria-checked", "true");

    fireEvent.click(screen.getByRole("radio", { name: /Do modelo/ }));
    expect(onChange).toHaveBeenCalledWith("centered");
    fireEvent.click(screen.getByRole("radio", { name: /^Cartão/ }));
    expect(onChange).toHaveBeenCalledWith("card");
  });

  it("offers the Revista layout to a wedding only", () => {
    const { rerender } = render(<LayoutPicker value="centered" templateLayout="classic" onChange={() => {}} primaryColor="#B8452A" />);
    expect(screen.getByRole("radio", { name: /^Revista/ })).toBeInTheDocument();
    rerender(<LayoutPicker value="centered" templateLayout="classic" onChange={() => {}} primaryColor="#B8452A" birthday />);
    expect(screen.queryByRole("radio", { name: /^Revista/ })).not.toBeInTheDocument();
  });

  it("offers the Real layout to a birthday only", () => {
    const { rerender } = render(<LayoutPicker value="centered" templateLayout="classic" onChange={() => {}} primaryColor="#B8452A" />);
    expect(screen.queryByRole("radio", { name: /^Real/ })).not.toBeInTheDocument();
    rerender(<LayoutPicker value="centered" templateLayout="regal" onChange={() => {}} primaryColor="#B8452A" birthday />);
    expect(screen.getByRole("radio", { name: /^Real/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Do modelo/ })).toHaveAttribute("aria-checked", "true");
  });
});
