"use client";
import React, { useRef, useState, useEffect } from 'react';
import { Music, Play, Pause } from "lucide-react";

interface MusicPlayerProps {
  url: string;
  color: string;
  forcePlay: boolean;
}

export default function MusicPlayer({ url, color, forcePlay }: MusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const isYouTube = url.includes("youtube.com") || url.includes("youtu.be");

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(e => console.error("Autoplay blocked", e));
    }
    setPlaying(!playing);
  };

  useEffect(() => {
    if (forcePlay && audioRef.current && !playing) {
      audioRef.current.play().then(() => setPlaying(true)).catch(e => console.error("Playback failed", e));
    }
  }, [forcePlay]);

  return (
    <div className="music-player-wrap" style={{ position: "fixed", zIndex: 1000 }}>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse-music { 
          0% { transform: scale(1); box-shadow: 0 0 0 0 ${color}40; } 
          70% { transform: scale(1.05); box-shadow: 0 0 0 15px ${color}00; } 
          100% { transform: scale(1); box-shadow: 0 0 0 0 ${color}00; } 
        }
        .music-player-wrap { bottom: 2rem; right: 2rem; }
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
        @media (max-width: 480px) {
          .music-player-wrap { bottom: 6rem; right: 1rem; }
        }
      `}</style>
      
      {isYouTube ? (
        <a href={url} target="_blank" rel="noopener noreferrer" 
          className="music-player-btn"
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
          <audio ref={audioRef} src={url} loop />
          <button onClick={toggle} 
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
        </>
      )}
    </div>
  );
}
