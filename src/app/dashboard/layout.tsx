import type { Metadata } from "next";
import DashboardMarker from "@/components/dashboard/DashboardMarker";
import ActingAsBanner from "@/components/admin/ActingAsBanner";

export const metadata: Metadata = { title: { default: "Os seus convites | Vitana.rsvp", template: "%s | Vitana.rsvp" } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DashboardMarker />
      <ActingAsBanner />
      {children}
    </>
  );
}
