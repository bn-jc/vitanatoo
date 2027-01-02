import { expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import MessageBucketHint from "./MessageBucketHint";

it("sending by hand, doesn't point at a button that isn't there or at tables", () => {
  const { rerender } = render(<MessageBucketHint filter="NUDGE" byHand />);
  expect(screen.getByText(/ainda não responderam/)).not.toHaveTextContent("Reenviar convite");
  rerender(<MessageBucketHint filter="CONFIRMED" byHand />);
  expect(screen.getByText(/Já confirmaram/)).not.toHaveTextContent("mesa");
  rerender(<MessageBucketHint filter="NUDGE" />);
  expect(screen.getByText(/ainda não responderam/)).toHaveTextContent("Reenviar convite");
});
