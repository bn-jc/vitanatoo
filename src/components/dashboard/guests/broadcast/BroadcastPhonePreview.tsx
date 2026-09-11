"use client";
import { parseWhatsAppFormat } from "@/lib/parseWhatsAppFormat";
import { getInitials, getNameHue } from "@/lib/guestAvatar";

interface BroadcastPhonePreviewProps {
  guestName: string;
  message: string;
}

export default function BroadcastPhonePreview({
  guestName,
  message,
}: BroadcastPhonePreviewProps) {
  return (
    <div className="field">
      <label className="label">Antevisão da Mensagem</label>
      <div
        style={{
          background: "#0b141a",
          borderRadius: "1.25rem",
          overflow: "hidden",
          border: "1px solid #2a3942",
          fontFamily: "var(--font)",
          boxShadow: "0 8px 30px rgba(0,0,0,0.12)",
        }}
      >
        {/* WA Header Bar */}
        <div
          style={{
            background: "#202c33",
            padding: "0.65rem 1rem",
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            borderBottom: "1px solid #121b22",
          }}
        >
          {(() => {
            const initials = getInitials(guestName);
            const hue = getNameHue(guestName);
            return (
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: `linear-gradient(135deg, hsl(${hue} 65% 55%), hsl(${(hue +
                    40) %
                    360} 70% 60%))`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  fontWeight: 800,
                  fontSize: "0.85rem",
                  flexShrink: 0,
                }}
              >
                {initials}
              </div>
            );
          })()}
          <div>
            <div
              style={{
                color: "#e9edef",
                fontWeight: 700,
                fontSize: "0.9rem",
                lineHeight: 1.2,
              }}
            >
              {guestName}
            </div>
            <div
              style={{
                color: "#8696a0",
                fontSize: "0.7rem",
                display: "flex",
                alignItems: "center",
                gap: "0.25rem",
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: "#25D366",
                }}
              />
              online
            </div>
          </div>
          <div
            style={{
              marginLeft: "auto",
              display: "flex",
              gap: "1.2rem",
              color: "#aebac1",
              fontSize: "1rem",
            }}
          >
            <span>📹</span>
            <span>📞</span>
            <span>⋮</span>
          </div>
        </div>
        {/* Chat area with wallpaper pattern */}
        <div
          style={{
            padding: "1.25rem 0.85rem",
            minHeight: 130,
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            alignItems: "flex-end",
            background: "#0b141a",
            backgroundImage:
              "radial-gradient(#1f2c34 0.8px, transparent 0.8px), radial-gradient(#1f2c34 0.8px, #0b141a 0.8px)",
            backgroundSize: "16px 16px",
            backgroundPosition: "0 0, 8px 8px",
          }}
        >
          <div
            style={{
              background: "#005c4b", // WA dark mode outgoing message
              borderRadius: "0.6rem 0.6rem 0 0.6rem",
              padding: "0.65rem 0.85rem",
              maxWidth: "88%",
              display: "inline-flex",
              flexDirection: "column",
              gap: "0.25rem",
              position: "relative",
              boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
            }}
          >
            {/* Message pointer tail */}
            <div
              style={{
                position: "absolute",
                right: "-6px",
                top: 0,
                width: 0,
                height: 0,
                borderStyle: "solid",
                borderWidth: "0 0 10px 8px",
                borderColor: "transparent transparent transparent #005c4b",
              }}
            />

            <div
              style={{
                whiteSpace: "pre-wrap",
                lineHeight: 1.5,
                wordBreak: "break-word",
                overflowWrap: "break-word",
                color: "#e9edef",
                fontSize: "0.86rem",
              }}
            >
              {parseWhatsAppFormat(message)}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
                gap: "0.15rem",
                marginTop: "0.1rem",
              }}
            >
              <span style={{ fontSize: "0.6rem", color: "#8696a0", opacity: 0.8 }}>
                {new Date().toLocaleTimeString("pt-PT", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
              <svg viewBox="0 0 16 15" width="13" height="12" fill="none">
                <path
                  d="M15 3L8.5 9.5L5.5 6.5M11.5 3L8.5 6M2 7.5L5 10.5"
                  stroke="#53bdeb"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Bottom Input Mockup */}
        <div
          style={{
            background: "#1f2c34",
            padding: "0.5rem 0.75rem",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            borderTop: "1px solid #2a3942",
          }}
        >
          <div
            style={{
              background: "#2a3942",
              borderRadius: "999px",
              padding: "0.4rem 0.75rem",
              display: "flex",
              alignItems: "center",
              flex: 1,
              gap: "0.65rem",
              color: "#8696a0",
              fontSize: "0.85rem",
            }}
          >
            <span style={{ fontSize: "1.1rem", cursor: "default" }}>😊</span>
            <span
              style={{
                flex: 1,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                color: "#8696a0",
                opacity: 0.85,
              }}
            >
              Mensagem
            </span>
            <span
              style={{
                transform: "rotate(45deg)",
                fontSize: "1.05rem",
                cursor: "default",
              }}
            >
              📎
            </span>
            <span style={{ fontSize: "1.1rem", cursor: "default" }}>📷</span>
          </div>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: "#00a884",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: "0.9rem",
              flexShrink: 0,
            }}
          >
            🎤
          </div>
        </div>
      </div>
    </div>
  );
}
