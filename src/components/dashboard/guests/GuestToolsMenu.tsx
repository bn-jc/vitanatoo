"use client";
import React, { useEffect, useRef, useState } from "react";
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

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={rootRef} style={{ position: "relative" }}>
      <button type="button" className="btn btn-ghost" style={{ fontSize: "0.85rem" }} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {hasGuests ? <><MoreHorizontal size={16} /> Mais</> : "Já tem a lista em Excel?"}
      </button>
      <input ref={fileRef} type="file" accept=".xlsx, .xls, .csv" onChange={onImport} style={{ display: "none" }} aria-label="Ficheiro Excel ou CSV" />
      {open && (
        <div role="menu" className="guest-tools-menu glass">
          <MenuItem icon={<Upload size={17} />} label="Importar do Excel" hint="Adicionar ou atualizar convidados a partir de um ficheiro" onClick={() => { setOpen(false); fileRef.current?.click(); }} />
          <MenuItem
            icon={<Download size={17} />}
            label={hasGuests ? "Exportar para Excel" : "Descarregar modelo Excel"}
            hint={hasGuests ? "Pode editar e voltar a importar" : "Preencha-o e importe-o aqui"}
            onClick={() => { setOpen(false); onExport(); }}
          />
          <MenuItem icon={<Printer size={17} />} label="Lista da Porta" hint="Os confirmados, para imprimir e usar na entrada do evento" onClick={() => { setOpen(false); onPrintDoorList(); }} />
        </div>
      )}
    </div>
  );
}
