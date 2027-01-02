"use client";
import React, { useEffect, useRef, useState } from "react";
import { itemKeys } from "@/lib/tab-keys";
import { MoreHorizontal, Download, Upload, Printer } from "lucide-react";

interface GuestToolsMenuProps {
  hasGuests: boolean;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onExport: () => void;
  onPrintDoorList: () => void;
}

function MenuItem({ icon, label, hint, onClick }: { icon: React.ReactNode; label: string; hint: string; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" className="guest-tools-item" onClick={onClick}>
      {icon}
      <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", minWidth: 0 }}>
        <span style={{ fontWeight: 700 }}>{label}</span>
        <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2))", fontWeight: 500, textAlign: "left" }}>{hint}</span>
      </span>
    </button>
  );
}

/**
 * The guest list's less frequent tools (import, export, door list) behind
 * one "Mais" button, so the search box gets the room on desktop and phones
 * can reach them too.
 */
export default function GuestToolsMenu({ hasGuests, onImport, onExport, onPrintDoorList }: GuestToolsMenuProps) {
  const [open, setOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  /** Closing leaves the keyboard on the button, not nowhere. */
  const close = () => { buttonRef.current?.focus(); setOpen(false); };

  useEffect(() => {
    if (!open) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const dismiss = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        buttonRef.current?.focus();
      } else if (rootRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("mousedown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, [open]);

  return (
    <div ref={rootRef} style={{ position: "relative" }}>
      <button ref={buttonRef} type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem" }} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {hasGuests ? <><MoreHorizontal size={16} /> Mais</> : "Já tem a lista em Excel?"}
      </button>
      <input ref={fileRef} type="file" accept=".xlsx, .xls, .csv" onChange={onImport} style={{ display: "none" }} aria-label="Ficheiro Excel ou CSV" />
      {open && (
        <div ref={menuRef} role="menu" className="guest-tools-menu glass" onKeyDown={itemKeys} onBlur={(e) => { if (e.relatedTarget && !rootRef.current?.contains(e.relatedTarget)) setOpen(false); }}>
          <MenuItem icon={<Upload size={17} />} label="Importar do Excel" hint="Adicionar ou atualizar convidados a partir de um ficheiro" onClick={() => { close(); fileRef.current?.click(); }} />
          <MenuItem
            icon={<Download size={17} />}
            label={hasGuests ? "Exportar para Excel" : "Descarregar modelo Excel"}
            hint={hasGuests ? "Pode editar e voltar a importar" : "Preencha-o e importe-o aqui"}
            onClick={() => { close(); onExport(); }}
          />
          <MenuItem icon={<Printer size={17} />} label="Lista da Porta" hint="Os confirmados, para imprimir e usar na entrada do evento" onClick={() => { close(); onPrintDoorList(); }} />
        </div>
      )}
    </div>
  );
}
