import type { Metadata } from "next";

export const metadata: Metadata = { title: "A sua conta" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
