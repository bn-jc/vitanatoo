"use client";
import React from "react";
import type { Invitation, InviteColors, InviteFonts } from "@/lib/invitations";
import { parseParagraphAlign, renderFormattedText } from "@/lib/richText";
import { storyPhotoPosition } from "@/lib/cover-focus";
import SmallPhoto from "../SmallPhoto";
import SectionTitle from "../SectionTitle";

/** The couple's story as a magazine article: a large photo, the title, and
 * the text with a drop cap. */
export default function MagazineStory({ inv, c, f }: { inv: Invitation; c: InviteColors; f: InviteFonts }) {
  const paragraphs = inv.storyContent?.split("\n").filter(Boolean) ?? [];
  return (
    <section id="story" className={`mag-section mag-story${inv.storyImage ? "" : " mag-story-single"}`}>
      {inv.storyImage && (
        <div className="mag-story-photo">
          <SmallPhoto src={inv.storyImage} sizes="(max-width: 768px) 100vw, 480px" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: storyPhotoPosition(inv) }} alt="" />
        </div>
      )}
      <div style={{ minWidth: 0 }}>
        {inv.storyTitle?.trim() && <SectionTitle title={inv.storyTitle} colors={c} fonts={f} />}
        {paragraphs.map((line, i) => {
          const { align, text } = parseParagraphAlign(line);
          return (
            <p key={i} className={i === 0 && align === "left" ? "mag-dropcap" : undefined} style={{ margin: i ? "1.1rem 0 0" : 0, fontSize: "1.1rem", lineHeight: 1.7, color: c.text, textAlign: align, maxWidth: "62ch", overflowWrap: "anywhere", "--mag-heading": `'${f.heading}', serif` } as React.CSSProperties}>
              {renderFormattedText(text, "story", c)}
            </p>
          );
        })}
      </div>
    </section>
  );
}
