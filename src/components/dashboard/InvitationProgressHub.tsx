"use client";
import React from "react";
import Link from "next/link";
import { Sparkles, ChevronRight, Share2 } from "lucide-react";
import { type Invitation } from "@/lib/invitations";
import CupidTipCard from "./CupidTipCard";

interface TaskItem {
  id: string;
  label: string;
  done: boolean;
  desc: string;
  tab: string;
  actionText: string;
  statusText: string;
  statusColor: string;
  statusBg: string;
  isOptional?: boolean;
}

interface InvitationProgressHubProps {
  inv: Invitation;
  id: string;
  score: number;
  pendingCount: number;
  optHubCollapsed: boolean;
  setOptHubCollapsed: (collapsed: boolean) => void;
  setShowShareModal: (show: boolean) => void;
  tasks: TaskItem[];
  level: {
    title: string;
    desc: string;
    color: string;
    bgColor: string;
  };
  cupidTip: {
    title: string;
    text: string;
    actionText: string;
    actionUrl: string | null;
  };
}

export default function InvitationProgressHub({
  inv,
  id,
  score,
  pendingCount,
  optHubCollapsed,
  setOptHubCollapsed,
  setShowShareModal,
  tasks,
  level,
  cupidTip
}: InvitationProgressHubProps) {
  const levelTitle = level.title;
  const levelDesc = level.desc;
  const levelColor = level.color;
  const levelBg = level.bgColor;

  const tmplName = inv.templateId ? (inv.templateId.charAt(0).toUpperCase() + inv.templateId.slice(1)) : "Onyx";

  if (optHubCollapsed) {
    return (
      <div style={{ 
        background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))", 
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        border: "1px solid hsl(var(--border))", 
        borderRadius: "1.25rem", 
        padding: "1rem 1.5rem", 
        marginBottom: "2rem",
        boxShadow: "0 8px 30px rgba(0, 0, 0, 0.04)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "1rem"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <Sparkles size={16} color="hsl(var(--p))" className={score < 100 ? "beat-animation" : undefined} />
            <span style={{ fontWeight: 700, fontSize: "0.92rem", color: "hsl(var(--fg))" }}>Centro de Excelência</span>
          </div>
          <div style={{ width: 1, height: 16, background: "hsl(var(--border))" }} />
          <span style={{ 
            fontSize: "0.78rem", 
            fontWeight: 800, 
            color: score === 100 ? "hsl(145 60% 45%)" : "hsl(var(--p))", 
            background: score === 100 ? "hsl(145 60% 50%/0.08)" : "hsl(var(--p)/0.08)",
            padding: "0.2rem 0.65rem", 
            borderRadius: "999px",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.25rem"
          }}>
            Força do Convite: {score}%
          </span>
          <span style={{ 
            fontSize: "0.75rem", 
            fontWeight: 700, 
            color: levelColor, 
            background: levelBg,
            padding: "0.2rem 0.65rem", 
            borderRadius: "999px",
            display: "inline-flex",
            alignItems: "center"
          }}>
            {levelTitle}
          </span>
          {pendingCount > 0 && (
            <span style={{ fontSize: "0.82rem", color: "hsl(var(--fg2))" }}>
              · {pendingCount} {pendingCount === 1 ? "recomendação pendente" : "recomendações pendentes"}
            </span>
          )}
        </div>
        
        <button 
          onClick={() => setOptHubCollapsed(false)}
          className="btn btn-ghost"
          style={{ 
            padding: "0.45rem 1rem", 
            fontSize: "0.8rem", 
            fontWeight: 700, 
            borderRadius: "999px", 
            display: "flex", 
            alignItems: "center", 
            gap: "0.35rem",
            border: "1px solid hsl(var(--border))",
            background: "hsl(var(--card2))"
          }}
        >
          Otimizar Convite <ChevronRight size={14} style={{ transform: "rotate(90deg)", color: "hsl(var(--p))" }} />
        </button>
      </div>
    );
  }

  return (
    <div style={{ 
      background: "linear-gradient(135deg, hsl(var(--card)/0.85), hsl(var(--bg2)/0.85))", 
      backdropFilter: "blur(24px)",
      WebkitBackdropFilter: "blur(24px)",
      border: "1px solid hsl(var(--border))", 
      borderRadius: "1.75rem", 
      padding: "2rem", 
      marginBottom: "2.5rem",
      boxShadow: "0 10px 30px rgba(0, 0, 0, 0.05)"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1.5rem", marginBottom: "1.5rem" }}>
        <div>
          <h3 style={{ fontFamily: "var(--serif)", fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Sparkles size={20} color="hsl(var(--p))" /> Centro de Excelência do Convite
          </h3>
          <p style={{ color: "hsl(var(--fg2))", fontSize: "0.9rem", marginBottom: "0.5rem" }}>
            Siga as recomendações abaixo para que o vosso convite digital fique 100% incrível e completo!
          </p>
          <div style={{ display: "inline-flex", flexDirection: "column", gap: "0.25rem", marginBottom: "0.5rem" }}>
            <span style={{ 
              fontSize: "0.8rem", 
              fontWeight: 700, 
              color: levelColor, 
              background: levelBg,
              padding: "0.25rem 0.75rem", 
              borderRadius: "0.5rem",
              border: `1px solid ${levelColor}20`,
              width: "fit-content"
            }}>
              Nível Atual: <strong>{levelTitle}</strong>
            </span>
            <span style={{ fontSize: "0.75rem", color: "hsl(var(--fg2)/0.8)" }}>{levelDesc}</span>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowShareModal(true)}
              style={{
                padding: "0.3rem 0.75rem",
                fontSize: "0.75rem",
                fontWeight: 700,
                borderRadius: "0.5rem",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                border: "1px solid hsl(var(--border))",
                background: "hsl(var(--card2))",
                marginTop: "0.5rem",
                color: "hsl(var(--p))",
                width: "fit-content",
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              <Share2 size={13} /> Partilhar Conquista 🌟
            </button>
          </div>
        </div>
        
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ width: 65, height: 65, display: "flex", alignItems: "center", justifyContent: "center", marginRight: "0.25rem" }} title="Complete tarefas para construir o vosso bolo de casamento! 🎂">
            <svg viewBox="0 0 100 100" style={{ width: "100%", height: "100%", filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.03))" }}>
              {/* Base Plate */}
              <line x1="10" y1="90" x2="90" y2="90" stroke="hsl(var(--border))" strokeWidth="4" strokeLinecap="round" />
              
              {/* Tier 1 (Base) - active if score >= 40 */}
              <rect 
                x="20" y="65" width="60" height="25" rx="3" 
                fill={score >= 40 ? "url(#cake-gradient-1)" : "none"} 
                stroke={score >= 40 ? "hsl(var(--p))" : "hsl(var(--border))"} 
                strokeWidth="3" 
                strokeDasharray={score >= 40 ? "none" : "3 3"}
                style={{ transition: "all 0.5s ease" }}
              />
              
              {/* Tier 2 (Middle) - active if score >= 70 */}
              <rect 
                x="30" y="43" width="40" height="22" rx="3" 
                fill={score >= 70 ? "url(#cake-gradient-2)" : "none"} 
                stroke={score >= 70 ? "hsl(280 80% 50%)" : "hsl(var(--border))"} 
                strokeWidth="3" 
                strokeDasharray={score >= 70 ? "none" : "3 3"}
                style={{ transition: "all 0.5s ease" }}
              />

              {/* Tier 3 (Top) - active if score >= 90 */}
              <rect 
                x="40" y="23" width="20" height="20" rx="2" 
                fill={score >= 90 ? "url(#cake-gradient-3)" : "none"} 
                stroke={score >= 90 ? "hsl(340 80% 50%)" : "hsl(var(--border))"} 
                strokeWidth="3" 
                strokeDasharray={score >= 90 ? "none" : "3 3"}
                style={{ transition: "all 0.5s ease" }}
              />

              {/* Cake Topper (Heart) - active if score === 100 */}
              <g transform="translate(50, 13)">
                <path 
                  d="M-4,0 C-7,-3 -7,-7 -4,-9 C-1,-10 0,-7 0,-7 C0,-7 1,-10 4,-9 C7,-7 7,-3 4,0 L0,4 Z" 
                  fill={score === 100 ? "hsl(340 80% 55%)" : "none"} 
                  stroke={score === 100 ? "hsl(340 80% 55%)" : "hsl(var(--border))"} 
                  strokeWidth="2" 
                  className={score === 100 ? "beat-animation" : undefined}
                  style={{ transition: "all 0.5s ease" }}
                />
              </g>

              <defs>
                <linearGradient id="cake-gradient-1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--p)/0.8)" />
                  <stop offset="100%" stopColor="hsl(var(--p))" />
                </linearGradient>
                <linearGradient id="cake-gradient-2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(280 80% 60%/0.8)" />
                  <stop offset="100%" stopColor="hsl(280 80% 50%)" />
                </linearGradient>
                <linearGradient id="cake-gradient-3" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(340 80% 60%/0.8)" />
                  <stop offset="100%" stopColor="hsl(340 80% 50%)" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "hsl(var(--fg2))" }}>Força do Convite</div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: score === 100 ? "hsl(145 60% 50%)" : "hsl(var(--p))" }}>{score}%</div>
          </div>
          <div style={{ width: 60, height: 60, borderRadius: "50%", background: "hsl(var(--card2))", border: "4px solid hsl(var(--border))", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
            <div style={{ 
              position: "absolute", 
              inset: -4, 
              borderRadius: "50%", 
              border: `4px solid ${score === 100 ? "hsl(145 60% 50%)" : "hsl(var(--p))"}`, 
              clipPath: `polygon(50% 50%, 50% 0%, ${score >= 25 ? "100% 0%," : ""} ${score >= 50 ? "100% 100%," : ""} ${score >= 75 ? "0% 100%," : ""} ${score >= 100 ? "0% 0%," : ""} 50% 0%)`,
              transition: "all 0.5s ease"
            }} />
            <Sparkles size={22} color={score === 100 ? "hsl(145 60% 50%)" : "hsl(var(--p))"} className={score === 100 ? "beat-animation" : undefined} />
          </div>
          <button 
            type="button"
            onClick={() => setOptHubCollapsed(true)}
            className="btn btn-ghost"
            style={{ 
              padding: "0.45rem 1rem", 
              fontSize: "0.8rem", 
              fontWeight: 700, 
              borderRadius: "999px", 
              display: "flex", 
              alignItems: "center", 
              gap: "0.35rem",
              border: "1px solid hsl(var(--border))",
              background: "hsl(var(--card2))"
            }}
          >
            Ocultar <ChevronRight size={14} style={{ transform: "rotate(-90deg)", color: "hsl(var(--p))" }} />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div style={{ width: "100%", height: "8px", borderRadius: "999px", background: "hsl(var(--border))", overflow: "hidden", marginBottom: "2rem" }}>
        <div style={{ 
          height: "100%", 
          width: `${score}%`, 
          background: score === 100 ? "hsl(145 60% 50%)" : "linear-gradient(90deg, hsl(var(--p)), hsl(var(--p2)))", 
          borderRadius: "999px", 
          transition: "width 0.6s cubic-bezier(0.4, 0, 0.2, 1)" 
        }} />
      </div>

      {/* Dicas do Cupido Bubble */}
      <CupidTipCard cupidTip={cupidTip} setShowShareModal={setShowShareModal} />

      {/* Actionable recommendations list */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
        {tasks.map(task => (
          <div 
            key={task.id} 
            style={{ 
              background: "hsl(var(--card2)/0.4)", 
              border: `1px solid ${task.done ? "hsl(145 60% 50%/0.15)" : "hsl(var(--border))"}`,
              borderRadius: "1.25rem",
              padding: "1.25rem",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "0.75rem",
              transition: "all 0.2s"
            }}
          >
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem", gap: "0.5rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 700, fontSize: "0.95rem", color: task.done ? "hsl(var(--fg))" : "hsl(var(--fg2))" }}>{task.label}</span>
                  {task.isOptional && (
                    <span style={{ 
                      fontSize: "0.65rem", 
                      fontWeight: 700, 
                      color: "hsl(var(--fg2)/0.6)", 
                      background: "hsl(var(--border))", 
                      padding: "0.08rem 0.35rem", 
                      borderRadius: "4px",
                      letterSpacing: "0.03em"
                    }}>
                      Opcional
                    </span>
                  )}
                </div>
                <span style={{ 
                  fontSize: "0.72rem", 
                  fontWeight: 800, 
                  color: task.statusColor,
                  background: task.statusBg,
                  padding: "0.15rem 0.5rem",
                  borderRadius: "999px",
                  whiteSpace: "nowrap"
                }}>
                  {task.statusText}
                </span>
              </div>
              <p style={{ fontSize: "0.82rem", color: "hsl(var(--fg2)/0.8)", lineHeight: 1.4 }}>{task.desc}</p>
            </div>

            {!task.done ? (
              <Link 
                href={task.tab === "Convidados" ? `/dashboard/${id}/guests` : `/dashboard/${id}/settings?tab=${task.tab}`}
                className="btn btn-primary"
                style={{ 
                  padding: "0.45rem 1rem", 
                  fontSize: "0.8rem", 
                  fontWeight: 700, 
                  color: "white", 
                  width: "100%",
                  textAlign: "center",
                  justifyContent: "center"
                }}
              >
                {task.actionText} →
              </Link>
            ) : (
              <div style={{ 
                padding: "0.45rem 1rem", 
                fontSize: "0.8rem", 
                fontWeight: 700, 
                color: "hsl(145 60% 45%)", 
                textAlign: "center",
                background: "hsl(145 60% 50%/0.05)",
                borderRadius: "999px",
                border: "1px solid hsl(145 60% 50%/0.1)"
              }}>
                ✓ Perfeito
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
