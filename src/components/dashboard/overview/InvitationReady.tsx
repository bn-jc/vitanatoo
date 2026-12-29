"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ImagePlus, Loader2 } from "lucide-react";
import PhotoFailed from "./PhotoFailed";
import { useCoverPhoto } from "@/hooks/useCoverPhoto";
import type { Invitation } from "@/lib/invitations";
import { coverPhotoPosition } from "@/lib/cover-focus";
import { DEMO_ART } from "@/lib/demo-invitations";
import { isMissingPlace } from "@/lib/event-place";
import { isBirthday, ofHonoree } from "@/lib/invitation-types";
import { openingWords } from "@/lib/invitation-ideas";
import { holdIdeas } from "@/lib/idea-timing";
import { trackOnboarding } from "@/lib/posthog-client";
import { invitePreviewPath } from "@/lib/preview-link";

/**
 * What a just-created invitation opens on (`?created=true`): the real thing,
 * live in a phone, to open and scroll, with the buttons under it (pinned over
 * the bottom bar on a phone, so it comes first). The one thing offered is its cover
 * photo, framed on the faces by itself (src/lib/photo-upload.ts). Added here
 * it shows sharp for a moment, over the invitation as it loads, and does the
 * same for guests when they open a cover that otherwise only shows it blurred.
 */
export default function InvitationReady({ inv, onSaved, onDone }: { inv: Invitation; onSaved: (inv: Invitation) => void; onDone: () => void }) {
  const [added, setAdded] = useState(false);
  const { input, choose, progress, busy, failed } = useCoverPhoto(inv, onSaved, () => {
    trackOnboarding("cover_photo_added", { type: isBirthday(inv) ? "birthday" : "wedding", templateId: inv.templateId });
    setAdded(true);
  });
  // A template's own drawing (Livro de Histórias' moon) isn't their photo yet.
  const hasPhoto = added || (!!inv.splashImage && !inv.splashImage.startsWith(`${DEMO_ART}/`));
  const opening = openingWords(inv);
  // Both are said here: the dashboard doesn't repeat them right after.
  useEffect(() => holdIdeas(inv.id, ["cover-photo", "opening"], Date.now()), [inv.id]);

  return (
    <section className="inv-ready" aria-labelledby="inv-ready-title">
      <div className="inv-ready-text">
        <h1 id="inv-ready-title" className="onb-title">{isBirthday(inv) ? `O convite ${ofHonoree(inv)} está criado` : "O seu convite está criado"}</h1>
        <p className="onb-sub">{hasPhoto ? "Toque nele para ver a foto." : "Toque nele para o abrir."}</p>
      </div>
      <div className="inv-ready-phone">
        {/* A new photo reloads it. */}
        <iframe key={inv.splashImage || "none"} src={invitePreviewPath(inv)} title="O convite, como os convidados o veem" />
        {added && <img src={inv.splashImage} alt="" style={{ objectPosition: coverPhotoPosition(inv) }} />}
      </div>
      <div className="inv-ready-actions">
        <PhotoFailed reason={failed} />
        <input {...input} />
        {hasPhoto ? (
          <>
            <button type="button" className="btn btn-primary" onClick={onDone}>{isMissingPlace(inv) ? "Seguinte: local e horas" : "Ir para o painel"}</button>
            <Link href={`/dashboard/${inv.id}/settings/media#cover`} className="btn btn-ghost">Ajustar a foto</Link>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={choose}>
              {busy ? <><Loader2 className="spin" size={18} /> A preparar a foto{progress ? ` ${progress}%` : "…"}</> : <><ImagePlus size={18} /> {failed ? "Tentar de novo" : "Adicionar foto"}</>}
            </button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={onDone}>Agora não</button>
          </>
        )}
      </div>
      {opening && (
        <p className="inv-ready-note">
          Abre {opening}. Pode mudar em <Link href={`/dashboard/${inv.id}/settings/media#cover`}>Editar, Capa &amp; Aspeto</Link>.
        </p>
      )}
    </section>
  );
}
