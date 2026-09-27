"use client";
import { createPortal } from "react-dom";
import { useIsClient } from "@/hooks/useIsClient";

export default function Portal({ children }: { children: React.ReactNode }) {
  const isClient = useIsClient();

  if (!isClient) return null;

  return createPortal(children, document.body);
}
