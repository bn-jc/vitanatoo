"use client";
import React, { useRef, useState, useEffect } from 'react';
import { Music, Play, Pause, Captions } from "lucide-react";
import type { LyricLine } from "@/lib/invitations";
import LyricsOverlay from "./LyricsOverlay";
import { trackInviteFeature, type InviteTrackingContext } from "@/lib/posthog-client";

interface MusicPlayerProps {
  url: string;
  color: string;
  /** Starts by itself once the invitation opens; a demo waits to be asked. */
  forcePlay: boolean;
  lyrics?: LyricLine[];
  tracking?: InviteTrackingContext;
}

export default function MusicPlayer({ url, color, forcePlay, lyrics, tracking }: MusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);
  const isYouTube = url.includes("youtube.com") || url.includes("youtu.be");
  const hasLyrics = !isYouTube && !!lyrics && lyrics.length > 0;

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
      setManuallyPaused(true);
      trackInviteFeature("music", "pause", tracking);
    } else {
      audioRef.current.play().catch(e => console.error("Autoplay blocked", e));
      setManuallyPaused(false);
      trackInviteFeature("music", "play", tracking);
    }
    setPlaying(!playing);
  };

  useEffect(() => {
    if (isYouTube || manuallyPaused || !forcePlay) return;

    let hasStarted = false;

    const startPlayback = () => {
      if (hasStarted || !audioRef.current || manuallyPaused) return;
      audioRef.current.play()
        .then(() => {
          setPlaying(true);
          hasStarted = true;
          cleanUp();
        })
        .catch(e => console.warn("Playback failed on user gesture:", e));
    };

    const cleanUp = () => {
      window.removeEventListener('click', startPlayback);
      window.removeEventListener('touchstart', startPlayback);
      window.removeEventListener('keydown', startPlayback);
      window.removeEventListener('scroll', startPlayback);
    };

    if (forcePlay && audioRef.current && !playing) {
      audioRef.current.play()
        .then(() => {
          setPlaying(true);
          hasStarted = true;
        })
        .catch(() => {
          // Autoplay blocked by browser policy (e.g. on page refresh).
          // Register interaction fallback to play on first user action.
          window.addEventListener('click', startPlayback, { passive: true });
          window.addEventListener('touchstart', startPlayback, { passive: true });
          window.addEventListener('keydown', startPlayback, { passive: true });
          window.addEventListener('scroll', startPlayback, { passive: true });
        });
    }

    return () => cleanUp();
  }, [forcePlay, isYouTube, playing, manuallyPaused]);

  return (
    <div className="music-player-wrap" style={{ position: "fixed", zIndex: 1000 }}>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse-music { 
          0% { transform: scale(1); box-shadow: 0 0 0 0 ${color}40; } 
          70% { transform: scale(1.05); box-shadow: 0 0 0 15px ${color}00; } 
          100% { transform: scale(1); box-shadow: 0 0 0 0 ${color}00; } 
        }
        .music-player-wrap { top: 1.5rem; left: 1.5rem; display: flex; align-items: center; gap: 0.75rem; }
        .music-player-btn {
          transition: all 0.3s ease;
        }
        .music-player-btn:hover {
          transform: scale(1.1);
        }
        .music-player-trigger {
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .music-player-trigger:hover {
          transform: scale(1.1);
        }
        .music-player-lyrics-btn {
          transition: all 0.3s ease;
        }
        .music-player-lyrics-btn:hover {
          transform: scale(1.1);
        }
        @media (max-width: 480px) {
          .music-player-wrap { top: 1rem; left: 1rem; }
        }
      `}</style>

      {isYouTube ? (
        <a href={url} target="_blank" rel="noopener noreferrer" 
          className="music-player-btn"
          aria-label="Ouvir a música no YouTube"
          style={{ 
            width: "3.5rem", height: "3.5rem", borderRadius: "50%", 
            background: "rgba(255,255,255,0.1)", backdropFilter: "blur(12px)",
            border: `1px solid ${color}30`, color: color, 
            display: "flex", alignItems: "center", justifyContent: "center", 
            boxShadow: `0 15px 35px rgba(0,0,0,0.1)`, textDecoration: "none",
            touchAction: "manipulation", WebkitTapHighlightColor: "transparent"
          }}
        >
          <Music size={20} />
        </a>
      ) : (
        <>
          <audio ref={audioRef} src={url} loop preload="none" />
          <button type="button" onClick={toggle}
            aria-label={playing ? "Parar a música" : "Tocar a música"}
            className="music-player-trigger"
            style={{ 
              width: "3.5rem", height: "3.5rem", borderRadius: "50%", 
              background: "rgba(255,255,255,0.15)", backdropFilter: "blur(12px)",
              border: `1px solid ${color}40`, color: color, 
              display: "flex", alignItems: "center", justifyContent: "center", 
              cursor: "pointer", 
              boxShadow: `0 15px 45px rgba(0,0,0,0.15)`,
              animation: playing ? "pulse-music 2s infinite ease-in-out" : "none",
              position: "relative",
              touchAction: "manipulation", WebkitTapHighlightColor: "transparent"
            }}
          >
            {/* Spinning ring animation */}
            <div style={{
              position: "absolute",
              inset: "4px",
              borderRadius: "50%",
              border: `1px dashed ${color}30`,
              animation: playing ? "spin 8s linear infinite" : "none",
              opacity: playing ? 1 : 0,
              transition: "opacity 0.5s ease"
            }} />
            
            <div style={{ position: "relative", zIndex: 1 }}>
              {playing ? (
                <Pause size={20} style={{ filter: `drop-shadow(0 0 8px ${color}40)` }} />
              ) : (
                <Play size={20} style={{ marginLeft: 3 }} />
              )}
            </div>
          </button>

          {hasLyrics && (
            <button
              onClick={() => { setShowLyrics(true); trackInviteFeature("lyrics", "viewed", tracking); }}
              className="music-player-lyrics-btn"
              aria-label="Ver letra da música"
              style={{
                width: "2.75rem", height: "2.75rem", borderRadius: "50%",
                background: "rgba(255,255,255,0.15)", backdropFilter: "blur(12px)",
                border: `1px solid ${color}40`, color: color,
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer", boxShadow: `0 15px 35px rgba(0,0,0,0.12)`,
                touchAction: "manipulation", WebkitTapHighlightColor: "transparent"
              }}
            >
              <Captions size={18} />
            </button>
          )}

          {hasLyrics && showLyrics && (
            <LyricsOverlay
              lyrics={lyrics!}
              audioRef={audioRef}
              color={color}
              onClose={() => setShowLyrics(false)}
            />
          )}
        </>
      )}
    </div>
  );
}
