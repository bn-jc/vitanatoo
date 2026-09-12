import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import QueueEmptyState from "./QueueEmptyState";

describe("<QueueEmptyState />", () => {
  it("shows a 'no results' message including the search term when searching", () => {
    render(<QueueEmptyState searchTerm="Bruno" broadcastFilter="ALL" />);
    expect(screen.getByText("Sem resultados")).toBeInTheDocument();
    expect(screen.getByText(/Bruno/)).toBeInTheDocument();
  });

  it.each([
    ["NOT_SENT", /convidados pendentes receberam o convite inicial/],
    ["NUDGE", /convidados pendentes foram lembrados/],
    ["CONFIRMED", /Sem convidados confirmados adicionais/],
    ["ALL", /Todos os convidados da lista foram processados/],
  ])("shows the '%s' completion message when the queue is empty with no search", (filter, expectedText) => {
    render(<QueueEmptyState searchTerm="" broadcastFilter={filter as never} />);
    expect(screen.getByText("Fila Concluída!")).toBeInTheDocument();
    expect(screen.getByText(expectedText)).toBeInTheDocument();
  });
});
