import DashboardMarker from "@/components/dashboard/DashboardMarker";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DashboardMarker />
      {children}
    </>
  );
}
