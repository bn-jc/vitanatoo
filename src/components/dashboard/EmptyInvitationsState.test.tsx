import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import EmptyInvitationsState from "./EmptyInvitationsState";

describe("<EmptyInvitationsState />", () => {
  it("shows the first-invitation CTA and benefits when the user has none yet", () => {
    render(<EmptyInvitationsState hasInvitations={false} />);
    expect(screen.getByText("Comece o seu convite")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Criar Primeiro Convite/ })).toHaveAttribute("href", "/onboarding");
    expect(screen.getByText("Templates exclusivos")).toBeInTheDocument();
  });

  it("shows a 'no results' message with no CTA when invitations exist but the search matched none", () => {
    render(<EmptyInvitationsState hasInvitations />);
    expect(screen.getByText("Nenhum resultado")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Criar Primeiro Convite/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Templates exclusivos")).not.toBeInTheDocument();
  });
});
