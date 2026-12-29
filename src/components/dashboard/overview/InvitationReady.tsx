"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ImagePlus, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import { saveInvitationResult, type Invitation } from "@/lib/invitations";
import { REVEAL_COVER_STYLES, coverPhotoPosition } from "@/lib/cover-focus";
import { DEMO_ART } from "@/lib/demo-invitations";
import { isMissingPlace } from "@/lib/event-place";
import { isBirthday, ofHonoree } from "@/lib/invitation-types";
import { openingWords } from "@/lib/invitation-ideas";
import { holdIdeas } from "@/lib/idea-timing";
import { warmFaceDetector } from "@/lib/face-detect";
import { trackOnboarding } from "@/lib/posthog-client";
import { uploadFramedPhoto } from "@/lib/photo-upload";
import { invitePreviewPath } from "@/lib/preview-link";

/**
 * What a just-created invitation opens on (`?created=true`): the real thing,
 * live in a phone, to open and scroll. The one thing offered is its cover
 * photo, framed on the faces by itself (src/lib/photo-upload.ts). Added here
 * it shows sharp for a moment, over the invitation as it loads, and does the
 * same for guests when they open a cover that otherwise only shows it blurred.
 */
export default function InvitationReady({ inv, onSaved, onDone }: { inv: Invitation; onSaved: (inv: Invitation) => void; onDone: () => void }) {
  const { error } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [added, setAdded] = useState(false);
  // A template's own drawing (Livro de Histórias' moon) isn't their photo yet.
  const hasPhoto = added || (!!inv.splashImage && !inv.splashImage.startsWith(`${DEMO_ART}/`));
  const opening = openingWords(inv);
  const busy = progress !== null;
  // Both are said here: the dashboard doesn't repeat them right after.
  useEffect(() => holdIdeas(inv.id, ["cover-photo", "opening"], Date.now()), [inv.id]);

  const addPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || busy) return;
    setProgress(0);
    try {
      const { url, focus } = await uploadFramedPhoto(file, "splashImage", setProgress);
      const saved = await saveInvitationResult({
        ...inv, splashImage: url, splashFocus: focus,
        splashReveal: inv.splashReveal || (REVEAL_COVER_STYLES as readonly string[]).includes(inv.splashStyle || "envelope"),
      });
      if ("error" in saved) throw new Error(saved.error);
      trackOnboarding("cover_photo_added", { type: isBirthday(inv) ? "birthday" : "wedding", templateId: inv.templateId });
      setAdded(true);
      onSaved(saved.invitation);
    } catch (err) {
      error(err instanceof Error ? err.message : "Não foi possível adicionar a foto. Tente de novo.");
    } finally {
      setProgress(null);
    }
  };

  return (
    <section className="inv-ready" aria-labelledby="inv-ready-title">
      <div className="inv-ready-text">
        <h1 id="inv-ready-title" className="onb-title">{isBirthday(inv) ? `O convite ${ofHonoree(inv)} está criado` : "O seu convite está criado"}</h1>
        <p className="onb-sub">{hasPhoto ? "Toque nele para o abrir e ver a foto, tal como os convidados." : "Toque nele para o abrir, tal como os convidados."}</p>
      </div>
      <div className="inv-ready-actions">
        <input ref={fileRef} type="file" accept="image/*" aria-label="Foto de capa" hidden onChange={addPhoto} />
        {hasPhoto ? (
          <>
            <button type="button" className="btn btn-primary" onClick={onDone}>{isMissingPlace(inv) ? "Seguinte: local e horas" : "Ir para o painel"}</button>
            <Link href={`/dashboard/${inv.id}/settings/media#cover`} className="btn btn-ghost">Ajustar a foto</Link>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => { warmFaceDetector(); fileRef.current?.click(); }}>
              {busy ? <><Loader2 className="spin" size={18} /> A preparar a foto{progress ? ` ${progress}%` : "…"}</> : <><ImagePlus size={18} /> Adicionar foto de capa</>}
            </button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={onDone}>Agora não</button>
          </>
        )}
      </div>
      <div className="inv-ready-phone">
        {/* A new photo reloads it. */}
        <iframe key={inv.splashImage || "none"} src={invitePreviewPath(inv)} title="O convite, como os convidados o veem" />
        {added && <img src={inv.splashImage} alt="" style={{ objectPosition: coverPhotoPosition(inv) }} />}
      </div>
      {opening && (
        <p className="inv-ready-note">
          Abre {opening}, como no modelo. Pode mudar em <Link href={`/dashboard/${inv.id}/settings/media#cover`}>Editar, Capa &amp; Aspeto</Link>.
        </p>
      )}
    </section>
  );
}
