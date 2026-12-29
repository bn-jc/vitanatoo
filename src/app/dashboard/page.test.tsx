import { describe, it, expect, beforeEach, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";

const router = { push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/users", () => ({ getCurrentUser: vi.fn(), logoutUser: vi.fn() }));
vi.mock("@/lib/invitations", () => ({ getInvitations: vi.fn() }));

import { getCurrentUser } from "@/lib/users";
import { getInvitations } from "@/lib/invitations";
import DashboardHome from "./page";

const inv = (id: string, guestStats?: { total: number; confirmed: number; pending: number }, title = "") =>
  ({ id, title, brideName: "Ana", groomName: "João", status: "PUBLISHED", eventDate: "2026-11-14T15:00:00.000Z", guestStats });

beforeEach(() => {
  localStorage.clear();
  vi.mocked(getCurrentUser).mockReset().mockResolvedValue({ id: "u1", phone: "841234567", name: "Casal" } as never);
});

describe("<DashboardHome /> invitation list", () => {
  it("shows confirmed/total and pending people for each invitation", async () => {
    vi.mocked(getInvitations).mockResolvedValue([
      inv("sat", { total: 16, confirmed: 9, pending: 6 }),
      inv("sun", { total: 12, confirmed: 0, pending: 1 }),
    ] as never);
    render(<DashboardHome />);
    expect(await screen.findByText("9/16 confirmados")).toBeInTheDocument();
    expect(screen.getByText(/· 6 pendentes/)).toBeInTheDocument();
    expect(screen.getByText("0/12 confirmados")).toBeInTheDocument();
    expect(screen.getByText(/· 1 pendente$/)).toBeInTheDocument();
  });

  it("says when an invitation has no guests yet", async () => {
    vi.mocked(getInvitations).mockResolvedValue([inv("sat", { total: 0, confirmed: 0, pending: 0 })] as never);
    render(<DashboardHome />);
    expect(await screen.findByText("Ainda sem convidados")).toBeInTheDocument();
  });

  it("heads each invitation with its own title, falling back to the couple's names", async () => {
    vi.mocked(getInvitations).mockResolvedValue([
      inv("sat", undefined, "Sábado"),
      inv("sun", undefined, "Domingo"),
      inv("untitled", undefined, "  "),
    ] as never);
    render(<DashboardHome />);
    expect(await screen.findByText("Sábado")).toBeInTheDocument();
    expect(screen.getByText("Domingo")).toBeInTheDocument();
    expect(screen.getByText("Ana & João")).toBeInTheDocument();
  });
});

describe("<DashboardHome /> greeting and new invitation", () => {
  it("greets the owner by first name and offers a wedding or a birthday", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue({ id: "u1", phone: "841234567", name: "Benjamim Chambule" } as never);
    vi.mocked(getInvitations).mockResolvedValue([inv("sat", undefined, "Sábado")] as never);
    render(<DashboardHome />);
    expect(await screen.findByText(/, Benjamim$/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Casamento/ })).toHaveAttribute("href", "/dashboard/new");
    expect(screen.getByRole("link", { name: "Aniversário" })).toHaveAttribute("href", "/dashboard/new?tipo=aniversario");
    expect(screen.getByRole("link", { name: "Aniversário de casamento" })).toHaveAttribute("href", "/dashboard/new?tipo=aniversario-de-casamento");
  });
});

describe("<DashboardHome /> choosing how to list", () => {
  it("lists them as rows by default, and can switch to cards", async () => {
    vi.mocked(getInvitations).mockResolvedValue([inv("b", undefined, "Domingo"), inv("a", undefined, "Ayla")] as never);
    render(<DashboardHome />);
    expect(await screen.findByRole("radio", { name: /Lista/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("list")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Cartões/ }));
    expect(screen.getByRole("radio", { name: /Cartões/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("orders by name, and remembers the layout and order", async () => {
    vi.mocked(getInvitations).mockResolvedValue([inv("b", undefined, "Domingo"), inv("a", undefined, "Ayla")] as never);
    const { unmount } = render(<DashboardHome />);
    fireEvent.change(await screen.findByRole("combobox", { name: /Ordenar por/ }), { target: { value: "name" } });
    const rows = within(screen.getByRole("list")).getAllByRole("link");
    expect(rows.map((r) => r.getAttribute("href"))).toEqual(["/dashboard/a", "/dashboard/b"]);
    fireEvent.click(screen.getByRole("radio", { name: /Cartões/ }));
    unmount();

    render(<DashboardHome />);
    expect(await screen.findByRole("radio", { name: /Cartões/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("combobox", { name: /Ordenar por/ })).toHaveValue("name");
  });

  it("has nothing to choose with a single invitation", async () => {
    vi.mocked(getInvitations).mockResolvedValue([inv("a", undefined, "Ayla")] as never);
    render(<DashboardHome />);
    await screen.findByText("Ayla");
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
  });
});
