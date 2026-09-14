import { Heart } from "lucide-react";
import type { Invitation } from "@/lib/invitations";

interface CoupleShowcaseProps {
  inv: Invitation;
}

export default function CoupleShowcase({ inv }: CoupleShowcaseProps) {
  return (
    <div className="couple-showcase glass">
      <div className="couple-showcase-photos">
        <div className="couple-showcase-photo">
          {inv.brideImage ? <img src={inv.brideImage} alt="" /> : <div className="couple-showcase-placeholder">{inv.brideName?.[0]}</div>}
        </div>
        <div className="couple-showcase-heart">
          <Heart fill="white" color="white" size={14} />
        </div>
        <div className="couple-showcase-photo">
          {inv.groomImage ? <img src={inv.groomImage} alt="" /> : <div className="couple-showcase-placeholder">{inv.groomName?.[0]}</div>}
        </div>
      </div>
      <div className="couple-showcase-names">
        <span>{inv.brideName}</span>
        <span className="couple-showcase-and">&amp;</span>
        <span>{inv.groomName}</span>
      </div>
    </div>
  );
}
