"use client";
import React, { useRef, useState } from "react";
import { Play, Pause, Plus, Trash2, Clock } from "lucide-react";
import type { LyricLine } from "@/lib/invitations";

interface LyricsEditorProps {
  musicUrl: string | null | undefined;
  lyrics: LyricLine[];
  onChange: (lyrics: LyricLine[]) => void;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Parses "mm:ss" or a bare number of seconds; falls back to 0 on garbage input. */
function parseTime(value: string): number {
  const trimmed = value.trim();
  if (trimmed.includes(":")) {
    const [m, s] = trimmed.split(":");
    const minutes = parseInt(m, 10) || 0;
    const seconds = parseFloat(s) || 0;
    return minutes * 60 + seconds;
  }
  return parseFloat(trimmed) || 0;
}

export default function LyricsEditor({ musicUrl, lyrics, onChange }: LyricsEditorProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [draftTime, setDraftTime] = useState(0);
  const [draftPt, setDraftPt] = useState("");
  const [draftEn, setDraftEn] = useState("");

  const canUseMusic = !!musicUrl && musicUrl !== "none";

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) audioRef.current.pause();
    else audioRef.current.play().catch(() => {});
    setPlaying(!playing);
  };

  const captureTime = () => {
    if (audioRef.current) setDraftTime(Math.round(audioRef.current.currentTime * 10) / 10);
  };

  const addLine = () => {
    if (!draftPt.trim() && !draftEn.trim()) return;
    const next = [...lyrics, { time: draftTime, pt: draftPt.trim(), en: draftEn.trim() }]
      .sort((a, b) => a.time - b.time);
    onChange(next);
    setDraftPt("");
    setDraftEn("");
  };

  const removeLine = (index: number) => {
    onChange(lyrics.filter((_, i) => i !== index));
  };

  const updateLine = (index: number, patch: Partial<LyricLine>) => {
    onChange(lyrics.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <p style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))" }}>
        Adicione as linhas da letra com o momento (minuto:segundo) em que cada uma começa a tocar.
        Um botão aparece no convite para os convidados verem a letra sincronizada, em Português e Inglês.
      </p>

      {canUseMusic && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.75rem 1rem", borderRadius: "0.75rem", background: "hsl(var(--card2))", border: "1px solid hsl(var(--border))" }}>
          <audio ref={audioRef} src={musicUrl!} onEnded={() => setPlaying(false)} />
          <button
            type="button"
            onClick={toggle}
            className="btn btn-ghost"
            style={{ width: "2.25rem", height: "2.25rem", padding: 0, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <span style={{ fontSize: "0.8rem", color: "hsl(var(--fg2))", flex: 1 }}>
            Toque a música e use &quot;Marcar tempo&quot; no momento em que cada linha começa.
          </span>
          <button type="button" onClick={captureTime} className="btn btn-ghost" style={{ padding: "0.4rem 0.75rem", fontSize: "0.75rem", display: "flex", alignItems: "center", gap: "0.3rem", flexShrink: 0 }}>
            <Clock size={13} /> Marcar tempo
          </button>
        </div>
      )}

      {lyrics.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {lyrics.map((line, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "4.5rem 1fr 1fr auto", gap: "0.5rem", alignItems: "center" }}>
              <input
                type="text"
                className="input"
                value={formatTime(line.time)}
                onChange={e => updateLine(i, { time: parseTime(e.target.value) })}
                style={{ padding: "0.4rem 0.5rem", fontSize: "0.8rem", textAlign: "center" }}
                aria-label="Tempo"
              />
              <input
                type="text"
                className="input"
                value={line.pt}
                onChange={e => updateLine(i, { pt: e.target.value })}
                placeholder="Português"
                style={{ padding: "0.4rem 0.6rem", fontSize: "0.8rem" }}
              />
              <input
                type="text"
                className="input"
                value={line.en}
                onChange={e => updateLine(i, { en: e.target.value })}
                placeholder="English"
                style={{ padding: "0.4rem 0.6rem", fontSize: "0.8rem" }}
              />
              <button
                type="button"
                onClick={() => removeLine(i)}
                aria-label="Remover linha"
                style={{ background: "none", border: "none", color: "hsl(var(--error))", cursor: "pointer", padding: "0.4rem" }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "4.5rem 1fr 1fr auto", gap: "0.5rem", alignItems: "center" }}>
        <input
          type="text"
          className="input"
          value={formatTime(draftTime)}
          onChange={e => setDraftTime(parseTime(e.target.value))}
          style={{ padding: "0.4rem 0.5rem", fontSize: "0.8rem", textAlign: "center" }}
          aria-label="Tempo da nova linha"
        />
        <input
          type="text"
          className="input"
          value={draftPt}
          onChange={e => setDraftPt(e.target.value)}
          placeholder="Nova linha em Português"
          style={{ padding: "0.4rem 0.6rem", fontSize: "0.8rem" }}
        />
        <input
          type="text"
          className="input"
          value={draftEn}
          onChange={e => setDraftEn(e.target.value)}
          placeholder="New line in English"
          style={{ padding: "0.4rem 0.6rem", fontSize: "0.8rem" }}
        />
        <button
          type="button"
          onClick={addLine}
          aria-label="Adicionar linha"
          className="btn btn-primary"
          style={{ padding: "0.4rem", borderRadius: "0.5rem", color: "white", display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          <Plus size={15} />
        </button>
      </div>
    </div>
  );
}
