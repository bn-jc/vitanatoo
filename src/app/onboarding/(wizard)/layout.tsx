import ActingAsBanner from "@/components/admin/ActingAsBanner";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ActingAsBanner />
      {children}
    </>
  );
}
