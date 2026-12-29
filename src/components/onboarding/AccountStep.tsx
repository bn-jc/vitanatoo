import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Heart } from "lucide-react";
import SavedTheme from "@/components/ui/SavedTheme";
import DashboardMarker from "@/components/dashboard/DashboardMarker";
import { CONTINUE_READY_PATH } from "@/lib/ready-invitation";

/** The last step of making an invitation before having an account: signing up
 * or logging in, on the same page as the two steps before it. */
export default function AccountStep({ children }: { children: ReactNode }) {
  return (
    <main className="onb-page onb-account">
      <DashboardMarker />
      <span className="mkt-root" hidden />
      <SavedTheme />
      <header className="onb-head">
        <Link href="/" className="brand" aria-label="Vitana.rsvp, início">
          <span className="brand-icon"><Heart fill="white" color="white" size={18} /></span>
          <span className="onb-brand-name">Vitana.rsvp</span>
        </Link>
        <span className="onb-step">Passo 3 de 3</span>
      </header>
      <div className="onb-card">
        <Link href={CONTINUE_READY_PATH} className="onb-account-back"><ArrowLeft size={16} /> Voltar ao convite</Link>
        {children}
      </div>
    </main>
  );
}
