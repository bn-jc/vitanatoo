"use client";
import React, { useRef, useState } from "react";
import { X, Plus, Pencil, Trash2, Check, Loader2, Tag } from "lucide-react";
import Portal from "@/components/ui/Portal";
import { useDialogA11y } from "@/hooks/useDialogA11y";
import type { Guest, GuestGroup } from "@/lib/invitations";
import { DEFAULT_GUEST_GROUP_NAMES, GUEST_GROUP_NAME_MAX, sameGroupName } from "@/lib/guests/groups";

interface GuestGroupsModalProps {
  show: boolean;
  groups: GuestGroup[];
  guests: Guest[];
  /** Group names to suggest for this type of event (suggestedGroupNames). */
  suggestedNames?: readonly string[];
  /** Resolves true on success. */
  onCreate: (name: string) => Promise<boolean>;
  /** Resolves true on success. */
  onRename: (id: string, name: string) => Promise<boolean>;
  onDelete: (group: GuestGroup) => void;
  onClose: () => void;
}

const iconButton: React.CSSProperties = {
  padding: "0.45rem",
  borderRadius: "0.65rem",
  flexShrink: 0,
};

/** Create, rename and delete the invitation's guest groups. */
export default function GuestGroupsModal({
  show,
  groups,
  guests,
  suggestedNames = DEFAULT_GUEST_GROUP_NAMES,
  onCreate,
  onRename,
  onDelete,
  onClose,
}: GuestGroupsModalProps) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y(dialogRef, show, onClose);

  if (!show) return null;

  const suggestions = suggestedNames.filter((s) => !groups.some((g) => sameGroupName(g.name, s)));

  const run = async (action: () => Promise<boolean>, onDone: () => void) => {
    setBusy(true);
    try {
      if (await action()) onDone();
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name || busy) return;
    run(() => onCreate(name), () => setNewName(""));
  };

  const handleSaveRename = (e: React.FormEvent) => {
    e.preventDefault();
    const name = editName.trim();
    if (!editingId || !name || busy) return;
    run(() => onRename(editingId, name), () => setEditingId(null));
  };

  const memberCount = (groupId: string) =>
    guests.filter((g) => g.groupId === groupId).reduce((sum, g) => sum + g.count, 0);

  return (
    <Portal>
      <div
        onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        style={{
          position: "fixed", inset: 0, zIndex: 350, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)",
          display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", overflowY: "auto",
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="guest-groups-title"
          tabIndex={-1}
          className="modal-container anim-up"
          style={{
            outline: "none",
            width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto",
            background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "1.5rem",
            padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "1rem" }}>
            <div style={{ minWidth: 0 }}>
              <h3 id="guest-groups-title" style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", fontWeight: 700, margin: 0 }}>
                Grupos de Convidados
              </h3>
              <p style={{ margin: "0.35rem 0 0", fontSize: "0.85rem", color: "hsl(var(--fg2))", lineHeight: 1.45 }}>
                Cada convidado pertence a um grupo. Use-os para filtrar a lista e imprimir a lista de cada grupo.
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Fechar" className="btn btn-ghost" style={{ ...iconButton, borderRadius: "50%" }}>
              <X size={18} />
            </button>
          </div>

          {groups.length > 0 ? (
            <ul style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {groups.map((g) => (
                <li
                  key={g.id}
                  style={{
                    display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.6rem 0.75rem",
                    borderRadius: "0.9rem", border: "1px solid hsl(var(--border))", background: "hsl(var(--card2))",
                  }}
                >
                  {editingId === g.id ? (
                    <form onSubmit={handleSaveRename} style={{ display: "flex", alignItems: "center", gap: "0.5rem", flex: 1, minWidth: 0 }}>
                      <input
                        autoFocus
                        aria-label="Novo nome do grupo"
                        className="input"
                        maxLength={GUEST_GROUP_NAME_MAX}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setEditingId(null); } }}
                        style={{ padding: "0.45rem 0.75rem", fontSize: "0.9rem", flex: 1, minWidth: 0 }}
                      />
                      <button type="submit" className="btn btn-ghost" style={iconButton} aria-label="Guardar nome" disabled={busy}>
                        {busy ? <Loader2 size={15} className="spin" /> : <Check size={15} />}
                      </button>
                      <button type="button" className="btn btn-ghost" style={iconButton} aria-label="Cancelar" onClick={() => setEditingId(null)}>
                        <X size={15} />
                      </button>
                    </form>
                  ) : (
                    <>
                      <Tag size={15} style={{ color: "hsl(var(--p))", flexShrink: 0 }} />
                      <span style={{ flex: 1, minWidth: 0, fontWeight: 600, fontSize: "0.92rem", overflowWrap: "anywhere" }}>{g.name}</span>
                      <span style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", flexShrink: 0 }} title="Pessoas neste grupo">
                        {memberCount(g.id)} pess.
                      </span>
                      <button
                        type="button" className="btn btn-ghost" style={iconButton} aria-label={`Renomear ${g.name}`}
                        onClick={() => { setEditingId(g.id); setEditName(g.name); }}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button" className="btn btn-ghost" style={{ ...iconButton, color: "hsl(var(--error))" }} aria-label={`Eliminar ${g.name}`}
                        onClick={() => onDelete(g)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p style={{
              margin: 0, padding: "1.25rem", textAlign: "center", borderRadius: "1rem", fontSize: "0.85rem",
              border: "1px dashed hsl(var(--border))", color: "hsl(var(--fg2))",
            }}>
              Ainda não criou nenhum grupo.
            </p>
          )}

          <form onSubmit={handleAdd} style={{ display: "flex", gap: "0.5rem" }}>
            <input
              aria-label="Nome do novo grupo"
              className="input"
              placeholder="Novo grupo, ex.: Vizinhos"
              maxLength={GUEST_GROUP_NAME_MAX}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              style={{ flex: 1, minWidth: 0, padding: "0.6rem 1rem", fontSize: "0.9rem" }}
            />
            <button type="submit" className="btn btn-primary" style={{ color: "white", flexShrink: 0, padding: "0.6rem 1rem" }} disabled={busy || !newName.trim()}>
              <Plus size={16} /> Criar
            </button>
          </form>

          {suggestions.length > 0 && (
            <div>
              <div style={{ fontSize: "0.78rem", color: "hsl(var(--fg2))", marginBottom: "0.5rem", fontWeight: 600 }}>
                Sugestões
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => onCreate(s), () => {})}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: "0.25rem", padding: "0.35rem 0.75rem",
                      borderRadius: "999px", border: "1px dashed hsl(var(--p)/0.5)", background: "hsl(var(--p)/0.06)",
                      color: "hsl(var(--p))", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer",
                    }}
                  >
                    <Plus size={12} /> {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Portal>
  );
}
