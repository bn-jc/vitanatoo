"use client";
import { useId, useState } from "react";

/**
 * A customer's words, whole. On phones a long one starts with its first
 * paragraph and the rest opens in place with "Ler tudo" (`.quote-rest` in
 * globals.css); wider screens always show all of it.
 */
export default function QuoteText({ text }: { text: string[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const long = text.length > 1;
  const last = text.length - 1;
  return (
    <>
      <blockquote id={id} className={open ? "quote-text is-open" : "quote-text"} style={{ fontSize: long ? "1.05rem" : "clamp(1.1rem, 1.7vw, 1.3rem)" }}>
        {text.map((paragraph, i) => (
          <p key={paragraph} className={i > 0 ? "quote-rest" : undefined}>{i === 0 && "«"}{paragraph}{i === last && "»"}</p>
        ))}
      </blockquote>
      {long && (
        <button type="button" className="quote-more" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? "Ler menos" : "Ler tudo"}
        </button>
      )}
    </>
  );
}
