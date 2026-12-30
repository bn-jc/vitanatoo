"use client";
import React from "react";
import { Filter, ArrowUpDown } from "lucide-react";
import type { Table } from "@/lib/invitations";
import type { GuestQuickFilter, GuestSort } from "@/hooks/guests/useGuestFilters";

interface GuestListControlsProps {
  quickFilter: GuestQuickFilter;
  onQuickFilterChange: (filter: GuestQuickFilter) => void;
  sort: GuestSort;
  onSortChange: (sort: GuestSort) => void;
  tables: Table[];
  /** How many guests match, out of `total`. */
  shown: number;
  total: number;
  /** People (party sizes added up) among the `shown` guests. */
  shownPeople: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

const selectStyle: React.CSSProperties = {
  width: "auto",
  minWidth: 0,
  maxWidth: "100%",
  padding: "0.5rem 0.85rem 0.5rem 2.1rem",
  fontSize: "0.85rem",
  fontWeight: 600,
  borderRadius: "0.85rem",
};

/**
 * The guest list's "what am I looking at" row: a filter for the to-do views
 * that matter with a long list (who has no table, no phone, no invite yet,
 * hasn't opened it, or sits at a given table), the sort order, and how many
 * guests match.
 */
export default function GuestListControls({
  quickFilter, onQuickFilterChange, sort, onSortChange, tables, shown, total, shownPeople, hasActiveFilters, onClearFilters,
}: GuestListControlsProps) {
  return (
    <div className="guest-list-controls">
      <div className="input-wrap" style={{ flex: "0 1 auto", minWidth: 0 }}>
        <Filter className="input-icon" size={14} />
        <select aria-label="Filtrar convidados" className="input" value={quickFilter} onChange={(e) => onQuickFilterChange(e.target.value as GuestQuickFilter)} style={selectStyle}>
          <option value="ALL">Todos os convidados</option>
          <option value="NOT_SENT">Convite por enviar</option>
          <option value="NOT_OPENED">Ainda não abriram</option>
          <option value="MISSING_COMPANIONS">Faltam nomes de acompanhantes</option>
          <option value="FEWER_COMING">Vêm menos do que convidados</option>
          {(tables.length > 0 || quickFilter === "NO_TABLE") && <option value="NO_TABLE">Sem mesa</option>}
          <option value="NO_PHONE">Sem telemóvel</option>
          {tables.length > 0 && (
            <optgroup label="Por mesa">
              {tables.map((t) => (
                <option key={t.id} value={`table:${t.id}`}>{t.name}</option>
              ))}
            </optgroup>
          )}
        </select>
      </div>
      <div className="input-wrap" style={{ flex: "0 1 auto", minWidth: 0 }}>
        <ArrowUpDown className="input-icon" size={14} />
        <select aria-label="Ordenar convidados" className="input" value={sort} onChange={(e) => onSortChange(e.target.value as GuestSort)} style={selectStyle}>
          <option value="name">Nome (A–Z)</option>
          <option value="recent">Adicionados recentemente</option>
          <option value="responded">Responderam recentemente</option>
          <option value="opened">Abriram recentemente</option>
        </select>
      </div>
      <span className="guest-list-count" aria-live="polite">
        {shown === total ? `${total} ${total === 1 ? "convidado" : "convidados"}` : `${shown} de ${total} convidados`}
        {` · ${shownPeople} ${shownPeople === 1 ? "pessoa" : "pessoas"}`}
        {hasActiveFilters && (
          <button type="button" className="guest-bulk-link" style={{ marginLeft: "0.5rem" }} onClick={onClearFilters}>
            Limpar filtros
          </button>
        )}
      </span>
    </div>
  );
}
