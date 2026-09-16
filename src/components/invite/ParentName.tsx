import React from "react";
import { type InviteColors } from "@/lib/invitations";

/**
 * Renders a parent name, applying italic "em memória" styling
 * to the memorial annotation when present.
 */
interface ParentNameProps {
  name: string | null | undefined;
  colors: InviteColors;
}

export default function ParentName({ name, colors }: ParentNameProps) {
  if (!name) return null;
  const regex = /\(?(em mem[óo]ria)\)?/i;
  const match = name.match(regex);
  if (match) {
    const textToMute = match[0];
    const index = name.toLowerCase().indexOf(textToMute.toLowerCase());
    const mainName = name.substring(0, index).trim();
    const remaining = name.substring(index + textToMute.length).trim();
    return (
      <span>
        {mainName}
        {remaining && ` ${remaining}`}
        <span
          style={{
            fontSize: "0.55em",
            fontWeight: 500,
            fontStyle: "italic",
            opacity: 0.65,
            color: colors.muted,
            marginLeft: "0.35rem",
            letterSpacing: "0.02em",
            verticalAlign: "middle",
          }}
        >
          {textToMute}
        </span>
      </span>
    );
  }
  return <span>{name}</span>;
}
