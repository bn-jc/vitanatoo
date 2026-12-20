"use client";
import type { ReactNode } from "react";
import type { Invitation, InviteColors, InviteFonts } from "@/lib/invitations";
import { invitationType, videoTitle } from "@/lib/invitation-types";
import { coverPhotoPosition } from "@/lib/cover-focus";
import SectionTitle from "./SectionTitle";

interface VideoSectionProps {
  inv: Invitation;
  c: InviteColors;
  f: InviteFonts;
  renderScrollButton: (currentId: string) => ReactNode;
}

const FILL: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" };

/** The couple's video: a YouTube or Vimeo embed, else the file itself. */
function VideoPlayer({ inv, url }: { inv: Invitation; url: string }) {
  if (url.includes("youtube.com") || url.includes("youtu.be")) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${url.split('v=')[1]?.split('&')[0] || url.split('/').pop()}`}
        title="Wedding Video"
        style={FILL}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }
  if (url.includes("vimeo.com")) {
    return (
      <iframe
        src={`https://player.vimeo.com/video/${url.split('/').pop()}`}
        style={FILL}
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return (
    <video
      src={url}
      controls
      playsInline
      className="anim-scale"
      // The poster is the cover photo, so crop it (and the video) at the cover's point.
      style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: coverPhotoPosition(inv) }}
      poster={inv.splashImage || undefined}
    />
  );
}

export default function VideoSection({ inv, c, f, renderScrollButton }: VideoSectionProps) {
  if (!inv.showVideo || !inv.videoUrl) return null;
  return (
    <section id="video" style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", width: "100%", maxWidth: 800, padding: "4rem 1.5rem", boxSizing: "border-box" }}>
      <SectionTitle title={videoTitle(invitationType(inv))} colors={c} fonts={f} />
      <div className="glass" style={{ padding: "1rem", borderRadius: "2rem", overflow: "hidden", background: c.card, border: `1px solid ${c.primary}15`, width: "100%" }}>
        <div style={{ position: "relative", width: "100%", aspectRatio: "16/9", borderRadius: "1.25rem", overflow: "hidden", background: "black" }}>
          <VideoPlayer inv={inv} url={inv.videoUrl} />
        </div>
      </div>
      {renderScrollButton('video')}
    </section>
  );
}
