"use client";
import React, { useState } from "react";
import { useInstance } from "@/lib/InstanceContext";
import { SMALL_PHOTO_WIDTH, smallPhotoUrl } from "@/lib/photo-variants";

type SmallPhotoProps = Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet"> & {
  src: string | null | undefined;
  /** For a photo sometimes drawn large: the browser then picks the small copy
   * or the full photo by how wide it's drawn (an <img sizes>). Without it,
   * the small copy always (gallery tiles, the couple's photos). */
  sizes?: string;
};

/**
 * A photo from this instance's storage, loaded as its small copy where it's
 * drawn small (src/lib/photo-variants.ts): about a tenth of the data on a
 * phone. Photos from elsewhere (demos) load as they are, and a missing small
 * copy falls back to the full photo.
 */
export default function SmallPhoto({ src, sizes, onError, alt = "", ...img }: SmallPhotoProps) {
  const { photoBase } = useInstance();
  const small = smallPhotoUrl(src, photoBase);
  const [failed, setFailed] = useState<string | null>(null);
  const useSmall = !!small && failed !== small;
  return (
    <img
      {...img}
      alt={alt}
      src={useSmall && !sizes ? small : src || undefined}
      srcSet={useSmall && sizes ? `${small} ${SMALL_PHOTO_WIDTH}w, ${src} ${SMALL_PHOTO_WIDTH * 2}w` : undefined}
      sizes={useSmall ? sizes : undefined}
      onError={useSmall ? () => setFailed(small) : onError}
    />
  );
}
