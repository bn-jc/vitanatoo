import React from "react";

export const parseWhatsAppFormat = (text: string) => {
  if (!text) return "";
  return text.split("\n").map((line, lineIdx) => {
    let parts: React.ReactNode[] = [line];

    parts = parts.flatMap((part) => {
      if (typeof part !== "string") return part;
      const subParts = part.split(/\*(.*?)\*/g);
      return subParts.map((sub, idx) =>
        idx % 2 === 1 ? (
          <strong key={`b-${idx}`} style={{ fontWeight: 700, color: "#fff" }}>
            {sub}
          </strong>
        ) : (
          sub
        )
      );
    });

    parts = parts.flatMap((part) => {
      if (typeof part !== "string") return part;
      const subParts = part.split(/_(.*?)_/g);
      return subParts.map((sub, idx) =>
        idx % 2 === 1 ? (
          <em key={`i-${idx}`} style={{ fontStyle: "italic", opacity: 0.9 }}>
            {sub}
          </em>
        ) : (
          sub
        )
      );
    });

    parts = parts.flatMap((part) => {
      if (typeof part !== "string") return part;
      const subParts = part.split(/~(.*?)_/g);
      return subParts.map((sub, idx) =>
        idx % 2 === 1 ? (
          <span
            key={`s-${idx}`}
            style={{ textDecoration: "line-through", opacity: 0.6 }}
          >
            {sub}
          </span>
        ) : (
          sub
        )
      );
    });

    return <div key={lineIdx}>{parts}</div>;
  });
};
