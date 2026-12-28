import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

vi.mock("@/lib/invitations", () => ({ getRetentionDate: vi.fn() }));

import { getRetentionDate, type Invitation } from "@/lib/invitations";
import RetentionNotice from "./RetentionNotice";

const inv = { id: "inv1", eventDate: "2028-02-09T00:00:00.000Z", planId: "p1" } as Invitation;
const getRetentionDateMock = vi.mocked(getRetentionDate);

beforeEach(() => getRetentionDateMock.mockReset());

describe("RetentionNotice", () => {
  it("warns during the last 30 days, with the date and where to export the list", async () => {
    getRetentionDateMock.mockResolvedValue("2028-04-09T12:00:00.000Z");
    render(<RetentionNotice inv={inv} now={new Date("2028-04-01T12:00:00Z")} />);
    expect(await screen.findByText(/Este convite vai ser apagado a 9 de abril de 2028/i)).toBeInTheDocument();
    expect(screen.getByRole("note")).toHaveTextContent("daqui a 8 dias), 2 meses depois do evento");
    expect(screen.getByRole("link", { name: "exporte-a para Excel" })).toHaveAttribute("href", "/dashboard/inv1/guests");
  });

  it("says nothing earlier, or when the invitation won't be deleted", async () => {
    getRetentionDateMock.mockResolvedValue("2028-04-09T12:00:00.000Z");
    const { unmount } = render(<RetentionNotice inv={inv} now={new Date("2028-02-01T12:00:00Z")} />);
    await vi.waitFor(() => expect(getRetentionDateMock).toHaveBeenCalled());
    expect(screen.queryByRole("note")).toBeNull();
    unmount();

    getRetentionDateMock.mockResolvedValue(null);
    render(<RetentionNotice inv={{ ...inv, id: "inv2" }} />);
    await vi.waitFor(() => expect(getRetentionDateMock).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("note")).toBeNull();
  });
});
