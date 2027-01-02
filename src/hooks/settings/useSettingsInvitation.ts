import { useEffect, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { getInvitation, getMessages, type Invitation, type Message as GuestMessage } from "@/lib/invitations";
import { birthdayWords, isBirthday } from "@/lib/invitation-types";
import { getCurrentUser } from "@/lib/users";

/**
 * Loads the invitation being edited (redirecting away if there's no
 * logged-in owner or the invitation isn't theirs), fills in the same
 * sensible defaults the settings forms expect, and tracks whether the
 * in-memory copy has unsaved changes relative to what was last loaded/saved.
 */
export function useSettingsInvitation() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [inv, setInv] = useState<Invitation | null>(null);
  const [messages, setMessages] = useState<GuestMessage[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const initialInvRef = useRef<string | null>(null); // JSON snapshot for dirty detection

  useEffect(() => {
    async function load() {
      if (!id) return;
      // In parallel, not one after another: each is a round trip, and the
      // settings show a spinner until the invitation lands.
      const [user, data, msgs] = await Promise.all([
        getCurrentUser(), getInvitation(id as string), getMessages(id as string),
      ]);
      if (!user) {
        router.push("/login");
        return;
      }
      if (!data || data.userId !== user.id) { router.push("/dashboard"); return; }

      // Ensure arrays exist
      if (!data.galleryImages) data.galleryImages = [];
      if (!data.programItems) data.programItems = [];
      if (!data.registryItems) data.registryItems = [];
      if (!data.registryAccounts) data.registryAccounts = [];

      // Sensible text defaults: a birthday in its own words, never a wedding's
      const birthday = isBirthday(data);
      if (birthday) {
        const words = birthdayWords(data);
        for (const field of Object.keys(words) as (keyof typeof words)[]) if (!data[field]) data[field] = words[field];
      }
      if (!data.splashIntro) data.splashIntro = "Convite de Casamento";
      if (!data.splashButton) data.splashButton = "Abrir Convite";
      if (!data.welcomeText) data.welcomeText = "Convidam-vos ao";
      if (!data.eventTitle) data.eventTitle = "Casamento";
      if (!data.parentsText) data.parentsText = "Com a bênção de Deus";
      if (!data.storyTitle) data.storyTitle = "Nossa História";
      if (!data.programTitle) data.programTitle = "Programa do Dia";
      if (!data.galleryTitle) data.galleryTitle = "Galeria de Fotos";
      if (!data.messagesTitle) data.messagesTitle = "Felicitações";
      if (!data.rsvpTitle) data.rsvpTitle = "Confirmar Presença";
      if (!data.seatingTitle) data.seatingTitle = "Mapa de Mesas";
      if (!data.registryTitle) data.registryTitle = "Lista de Presentes";
      if (!birthday && !data.coupleTitle) data.coupleTitle = "Dois Caminhos, Um Destino";
      if (!birthday && !data.coupleSubtitle) data.coupleSubtitle = "Onde o amor se une para sempre";

      setInv(data);
      initialInvRef.current = JSON.stringify(data);
      setIsDirty(false);
      setMessages(msgs);
    }
    load();
  }, [id, router]);

  // State update wrapper — tracks dirty state
  const updateInv = (updates: Partial<Invitation>) => {
    setInv(prev => {
      if (!prev) return null;
      const next = { ...prev, ...updates };
      setIsDirty(initialInvRef.current !== JSON.stringify(next));
      return next;
    });
  };

  // Snapshots `saved` as the new clean baseline — call after a successful save.
  // Edits made while that save was in flight are newer than `saved`, so they
  // stay marked unsaved (and the next auto-save picks them up) instead of
  // being silently dropped.
  const markClean = (saved: Invitation) => {
    const baseline = JSON.stringify(saved);
    initialInvRef.current = baseline;
    setInv(prev => {
      setIsDirty(!!prev && JSON.stringify(prev) !== baseline);
      return prev;
    });
  };

  return { inv, setInv, updateInv, messages, setMessages, isDirty, markClean };
}
