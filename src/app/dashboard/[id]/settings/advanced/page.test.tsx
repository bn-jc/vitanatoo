import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const { state, user } = vi.hoisted(() => ({ state: { inv: {} as object, mode: "platform" }, user: vi.fn() }));
vi.mock("../SettingsContext", () => ({ useSettingsContext: () => ({ inv: state.inv, updateInv: vi.fn(), setConfirmModal: vi.fn() }) }));
vi.mock("@/lib/InstanceContext", () => ({ useInstance: () => ({ mode: state.mode }) }));
vi.mock("@/lib/users", () => ({ getCurrentUser: user }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), useSearchParams: () => null }));
import SettingsAdvancedPage from "./page";

const link = () => screen.getByLabelText(/Identificador/);
beforeEach(() => {
  state.inv = { id: "i", slug: "sabado", title: "A", type: "wedding", status: "PUBLISHED", brideName: "Ana", groomName: "Rui" };
  user.mockReset().mockResolvedValue({ phone: "841234567", name: "Ana" });
});

it("only shows a customer the link once published, and why", () => {
  render(<SettingsAdvancedPage />);
  expect(link()).toBeDisabled();
  expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();
  expect(screen.getByText(/fale connosco/)).toBeInTheDocument();
});

it("leaves it open in a draft, and to an admin helping", async () => {
  user.mockResolvedValue({ actingAdmin: { name: null, phone: "849999999" } });
  const { unmount } = render(<SettingsAdvancedPage />);
  await vi.waitFor(() => expect(link()).toBeEnabled());
  unmount();
  user.mockResolvedValue(null);
  state.inv = { ...state.inv, status: "DRAFT" };
  render(<SettingsAdvancedPage />);
  expect(link()).toBeEnabled();
  expect(screen.getByText(/Só o pode mudar antes de publicar/)).toBeInTheDocument();
});

it("offers to copy the tables only with a paid plan", () => {
  const { unmount } = render(<SettingsAdvancedPage />);
  fireEvent.click(screen.getByRole("button", { name: /Duplicar este Convite/ }));
  expect(screen.getByText("Lista de convidados")).toBeInTheDocument();
  expect(screen.queryByText("Mapa de mesas")).not.toBeInTheDocument();
  unmount();
  state.inv = { ...state.inv, planId: "p1" };
  render(<SettingsAdvancedPage />);
  fireEvent.click(screen.getByRole("button", { name: /Duplicar este Convite/ }));
  expect(screen.getByText("Mapa de mesas")).toBeInTheDocument();
});
