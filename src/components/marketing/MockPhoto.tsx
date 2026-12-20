"use client";
import { useEffect, useRef, useState } from "react";

/**
 * The cover photo in the landing page's invitation mock. A plain img: the demo
 * photo is on another host, which next/image would need configured. If it
 * can't load (a slow or blocked connection) it's left out, so the mock shows
 * its own background rather than the browser's broken-image icon.
 */
export default function MockPhoto({ src }: { src?: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // It may have failed before the page hydrated, when onError wasn't listening yet.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, []);
  if (failed || !src) return <div className="invite-mock-photo" />;
  return (
    <img
      ref={ref}
      className="invite-mock-photo"
      src={src}
      alt=""
      width={800}
      height={600}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
