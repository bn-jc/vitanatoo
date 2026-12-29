import { AlertCircle } from "lucide-react";

/** Why the cover photo wasn't added (useCoverPhoto), there until they try again. */
export default function PhotoFailed({ reason }: { reason: string | null }) {
  if (!reason) return null;
  return <p role="alert" className="photo-failed"><AlertCircle size={16} aria-hidden="true" /> <span>A foto não foi adicionada. {reason}</span></p>;
}
