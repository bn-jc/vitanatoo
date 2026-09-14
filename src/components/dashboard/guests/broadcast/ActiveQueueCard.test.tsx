import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ActiveQueueCard from "./ActiveQueueCard";
import type { Guest } from "@/lib/invitations";

function makeGuest(overrides: Partial<Guest> = {}): Guest {
  return { id: "g1", name: "Ana", slug: "ana", phone: "841234567", status: "PENDING", count: 1, invitationId: "inv1", openedCount: 0, ...overrides } as Guest;
}

function baseProps(overrides: Partial<React.ComponentProps<typeof ActiveQueueCard>> = {}) {
  const guest = overrides.currentGuest ?? makeGuest();
  const activeQueue = overrides.activeQueue ?? [guest as Guest];
  return {
    eventSlug: "sabado",
    currentGuest: guest,
    activeQueue,
    queueIndex: 0,
    setQueueIndex: vi.fn(),
    broadcastFilter: "NOT_SENT" as const,
    waTemplate: "Olá {{nome}}, veja: {{link}}",
    nudgeTemplate: "Lembrete {{nome}}",
    infoTemplate: "Info {{nome}}",
    sharedGuestIds: [],
    handleTouchStart: vi.fn(),
    handleTouchEnd: vi.fn(),
    sentOverlayGuestId: null,
    swipeHintShown: true,
    dismissSwipeHint: vi.fn(),
    confettiGuestId: null,
    sendingSMS: false,
    sendingWhatsApp: false,
    handleBroadcastWhatsAppShare: vi.fn(),
    handleBroadcastSMSSend: vi.fn(),
    unmarkAsShared: vi.fn(),
    markAsShared: vi.fn(),
    onSuccess: vi.fn(),
    startAutoAdvance: vi.fn(),
    cancelAutoAdvance: vi.fn(),
    autoAdvanceCountdown: null,
    ...overrides,
  };
}

describe("<ActiveQueueCard />", () => {
  it("renders nothing when there is no current guest", () => {
    const { container } = render(<ActiveQueueCard {...baseProps({ currentGuest: null })} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the guest's name, phone, and pluralized people/views counts", () => {
    render(<ActiveQueueCard {...baseProps({ currentGuest: makeGuest({ phone: "841234567", count: 2, openedCount: 3 }) })} />);
    // "Ana" also appears in the embedded BroadcastPhonePreview header — scope to the guest-details heading.
    expect(screen.getByText("Ana", { selector: "h3" })).toBeInTheDocument();
    expect(screen.getByText("841234567")).toBeInTheDocument();
    expect(screen.getByText(/2 pessoas/)).toBeInTheDocument();
    expect(screen.getByText(/3 visualizações/)).toBeInTheDocument();
  });

  it("warns about a missing phone instead of showing one", () => {
    render(<ActiveQueueCard {...baseProps({ currentGuest: makeGuest({ phone: undefined }) })} />);
    expect(screen.getByText(/Sem telemóvel configurado/)).toBeInTheDocument();
  });

  it("calls handleBroadcastWhatsAppShare and handleBroadcastSMSSend from their buttons", async () => {
    const handleBroadcastWhatsAppShare = vi.fn();
    const handleBroadcastSMSSend = vi.fn();
    const user = userEvent.setup();
    const guest = makeGuest();
    render(<ActiveQueueCard {...baseProps({ currentGuest: guest, handleBroadcastWhatsAppShare, handleBroadcastSMSSend })} />);

    await user.click(screen.getByRole("button", { name: /Enviar pelo WhatsApp/ }));
    expect(handleBroadcastWhatsAppShare).toHaveBeenCalledWith(guest);

    await user.click(screen.getByRole("button", { name: /Enviar por SMS/ }));
    expect(handleBroadcastSMSSend).toHaveBeenCalledWith(guest);
  });

  it("disables the SMS button while sendingSMS is true", () => {
    render(<ActiveQueueCard {...baseProps({ sendingSMS: true })} />);
    expect(screen.getByRole("button", { name: /Enviar por SMS/ })).toBeDisabled();
  });

  it("disables the WhatsApp button while sendingWhatsApp is true", () => {
    render(<ActiveQueueCard {...baseProps({ sendingWhatsApp: true })} />);
    expect(screen.getByRole("button", { name: /Enviar pelo WhatsApp/ })).toBeDisabled();
  });

  it("marks as shared (and starts auto-advance) when not yet shared", async () => {
    const markAsShared = vi.fn();
    const onSuccess = vi.fn();
    const startAutoAdvance = vi.fn();
    const user = userEvent.setup();
    render(<ActiveQueueCard {...baseProps({ sharedGuestIds: [], markAsShared, onSuccess, startAutoAdvance })} />);
    await user.click(screen.getByText("Marcar como Enviado"));
    expect(markAsShared).toHaveBeenCalledWith("g1");
    expect(onSuccess).toHaveBeenCalled();
    expect(startAutoAdvance).toHaveBeenCalled();
  });

  it("unmarks as shared when already shared", async () => {
    const unmarkAsShared = vi.fn();
    const user = userEvent.setup();
    render(<ActiveQueueCard {...baseProps({ sharedGuestIds: ["g1"] })} unmarkAsShared={unmarkAsShared} />);
    await user.click(screen.getByText("Marcar como Não Enviado"));
    expect(unmarkAsShared).toHaveBeenCalledWith("g1");
  });

  it("shows the sent overlay only for the current guest", () => {
    const { rerender } = render(<ActiveQueueCard {...baseProps({ sentOverlayGuestId: "someone-else" })} />);
    expect(screen.queryByText("Enviado!")).not.toBeInTheDocument();
    rerender(<ActiveQueueCard {...baseProps({ sentOverlayGuestId: "g1" })} />);
    expect(screen.getByText("Enviado!")).toBeInTheDocument();
  });

  it("shows the swipe hint only with more than one guest in the queue and not yet dismissed", () => {
    const twoGuests = [makeGuest({ id: "g1" }), makeGuest({ id: "g2" })];
    const { rerender } = render(<ActiveQueueCard {...baseProps({ swipeHintShown: true, activeQueue: twoGuests })} />);
    expect(screen.queryByText("Deslize para navegar")).not.toBeInTheDocument();

    rerender(<ActiveQueueCard {...baseProps({ swipeHintShown: false, activeQueue: twoGuests })} />);
    expect(screen.getByText("Deslize para navegar")).toBeInTheDocument();
  });

  it("shows the auto-advance countdown and cancels it", async () => {
    const cancelAutoAdvance = vi.fn();
    const user = userEvent.setup();
    render(<ActiveQueueCard {...baseProps({ autoAdvanceCountdown: 2, cancelAutoAdvance })} />);
    expect(screen.getByText(/A avançar em 2s/)).toBeInTheDocument();
    await user.click(screen.getByText("Cancelar"));
    expect(cancelAutoAdvance).toHaveBeenCalled();
  });

  describe("pagination", () => {
    const threeGuests = [makeGuest({ id: "1", name: "Ana" }), makeGuest({ id: "2", name: "Bruno" }), makeGuest({ id: "3", name: "Carla" })];

    it("disables Previous at the first item and Next at the last", () => {
      const { rerender } = render(<ActiveQueueCard {...baseProps({ activeQueue: threeGuests, queueIndex: 0, currentGuest: threeGuests[0] })} />);
      expect(screen.getByText("Anterior")).toBeDisabled();
      expect(screen.getByText("Seguinte")).toBeEnabled();

      rerender(<ActiveQueueCard {...baseProps({ activeQueue: threeGuests, queueIndex: 2, currentGuest: threeGuests[2] })} />);
      expect(screen.getByText("Seguinte")).toBeDisabled();
    });

    it("shows the next guest's name, or 'Último da fila' at the end", () => {
      const { rerender } = render(<ActiveQueueCard {...baseProps({ activeQueue: threeGuests, queueIndex: 0, currentGuest: threeGuests[0] })} />);
      expect(screen.getByText("Bruno")).toBeInTheDocument();

      rerender(<ActiveQueueCard {...baseProps({ activeQueue: threeGuests, queueIndex: 2, currentGuest: threeGuests[2] })} />);
      expect(screen.getByText("Último da fila")).toBeInTheDocument();
    });

    it("advances/retreats the queue index and cancels auto-advance", async () => {
      const setQueueIndex = vi.fn();
      const cancelAutoAdvance = vi.fn();
      const user = userEvent.setup();
      render(<ActiveQueueCard {...baseProps({ activeQueue: threeGuests, queueIndex: 1, currentGuest: threeGuests[1], setQueueIndex, cancelAutoAdvance })} />);

      await user.click(screen.getByText("Seguinte"));
      expect(cancelAutoAdvance).toHaveBeenCalled();
      expect(setQueueIndex.mock.calls[0][0](1)).toBe(2);

      await user.click(screen.getByText("Anterior"));
      expect(setQueueIndex.mock.calls[1][0](1)).toBe(0);
    });

    it("'Saltar' advances by one (capped at the last index), and is disabled once already at the end", async () => {
      const setQueueIndex = vi.fn();
      const user = userEvent.setup();
      const { rerender } = render(<ActiveQueueCard {...baseProps({ activeQueue: threeGuests, queueIndex: 0, currentGuest: threeGuests[0], setQueueIndex })} />);
      await user.click(screen.getByText("Saltar"));
      expect(setQueueIndex.mock.calls[0][0](0)).toBe(1); // Math.min(0+1, length-1)

      rerender(<ActiveQueueCard {...baseProps({ activeQueue: threeGuests, queueIndex: 2, currentGuest: threeGuests[2], setQueueIndex })} />);
      expect(screen.getByText("Saltar")).toBeDisabled();
    });
  });
});
