import DashboardMarker from "@/components/dashboard/DashboardMarker";
import ActingAsBanner from "@/components/admin/ActingAsBanner";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DashboardMarker />
      <ActingAsBanner />
      {children}
    </>
  );
}
