"use client";
import React from "react";
import SectionTitle from "./SectionTitle";
import { type Invitation, type InviteColors, type InviteFonts } from "@/lib/invitations";
import { renderFormattedText, parseParagraphAlign } from "@/lib/richText";
import { storyPhotoPosition } from "@/lib/cover-focus";
import SmallPhoto from "./SmallPhoto";
import MagazineStory from "./magazine/MagazineStory";
import { isWorld } from "@/lib/layouts";
import { useInviteLayout } from "./InviteLayoutContext";

interface StorySectionProps {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  renderScrollButton: (id: string) => React.ReactNode;
}

export default function StorySection({ inv, c, f, renderScrollButton }: StorySectionProps) {
  const layout = useInviteLayout();
  const magazine = layout === "magazine";
  const [open, close] = layout === "thread" || isWorld(layout) ? ["\u201C", "\u201D"] : [`"`, `"`];
  if (!inv.showStory) return null;
  if (magazine) return <MagazineStory inv={inv} c={c} f={f} />;

  return (
    <section
      id="story"
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        width: "100%",
        maxWidth: 800,
        textAlign: "center",
        padding: "3rem 1.5rem",
        boxSizing: "border-box",
      }}
    >
      {inv.storyTitle && inv.storyTitle.trim() !== "" && (
        <SectionTitle title={inv.storyTitle} colors={c} fonts={f} />
      )}
      <div className={`story-grid${inv.storyImage ? "" : " story-grid-single"}`}>
        {inv.storyImage && (
          <div
            className="story-img"
            style={{ borderRadius: "2rem", overflow: "hidden", boxShadow: "0 30px 60px rgba(0,0,0,0.15)" }}
          >
            <SmallPhoto src={inv.storyImage} sizes="(max-width: 768px) 100vw, 352px" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: storyPhotoPosition(inv) }} alt="" />
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", textAlign: "left" }}>
          {inv.storyContent
            ?.split("\n")
            .filter(Boolean)
            .map((line, i, arr) => {
              const isFirst = i === 0;
              const isLast = i === arr.length - 1;
              const { align, text: para } = parseParagraphAlign(line);
              return (
                <p
                  key={i}
                  style={{
                    fontFamily: `'${f.heading}', Georgia, serif`,
                    fontSize: "clamp(1.05rem, 2.8vw, 1.25rem)",
                    lineHeight: 1.85,
                    color: c.text,
                    opacity: 0.88,
                    margin: 0,
                    letterSpacing: "0.02em",
                    textAlign: align,
                    ...(layout === "thread" ? { fontFamily: `'${f.body}', sans-serif`, letterSpacing: 0, lineHeight: 1.7 } : {}),
                  }}
                >
                  {isFirst && open}{renderFormattedText(para, "story", c)}{isLast && close}
                </p>
              );
            })}
        </div>
      </div>
      {renderScrollButton("story")}
    </section>
  );
}
