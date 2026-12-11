import React, { useEffect, useState } from 'react';
import { MASCOT_IMAGES } from '../constants/assets';
import type { MascotMood } from '../types';

interface MascotAvatarProps {
  mood?: MascotMood;
  className?: string;
  alt?: string;
}

const cutoutCache = new Map<string, string>();
const cutoutPending = new Map<string, Promise<string>>();

function createTransparentCutout(src: string): Promise<string> {
  const cached = cutoutCache.get(src);
  if (cached) return Promise.resolve(cached);

  const pending = cutoutPending.get(src);
  if (pending) return pending;

  const promise = new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 400;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const imageData = ctx.getImageData(0, 0, size, size);
        const { data } = imageData;

        const isExteriorBg = (idx: number) => {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          // Remove white outer canvas AND pale cool-blue floor shadow outside the dark #16354d outline
          const minC = Math.min(r, g, b);
          const maxC = Math.max(r, g, b);
          const avg = (r + g + b) / 3;
          return avg >= 198 && minC >= 180 && maxC - minC <= 46;
        };

        const cleared = new Uint8Array(size * size);
        const queue = new Int32Array(size * size);
        let head = 0;
        let tail = 0;

        const enqueue = (x: number, y: number) => {
          if (x < 0 || x >= size || y < 0 || y >= size) return;
          const pos = y * size + x;
          if (cleared[pos]) return;
          const idx = pos * 4;
          if (!isExteriorBg(idx)) return;
          cleared[pos] = 1;
          queue[tail++] = pos;
        };

        for (let x = 0; x < size; x++) {
          enqueue(x, 0);
          enqueue(x, size - 1);
        }
        for (let y = 0; y < size; y++) {
          enqueue(0, y);
          enqueue(size - 1, y);
        }

        while (head < tail) {
          const pos = queue[head++];
          const x = pos % size;
          const y = (pos - x) / size;
          data[pos * 4 + 3] = 0;

          if (x > 0) enqueue(x - 1, y);
          if (x + 1 < size) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y + 1 < size) enqueue(x, y + 1);
        }

        // 2-pass exterior-only halo erosion (never enters the white lab coat interior)
        for (let pass = 0; pass < 2; pass++) {
          const toClear: number[] = [];
          const avgMin = pass === 0 ? 118 : 148;
          for (let y = 1; y < size - 1; y++) {
            for (let x = 1; x < size - 1; x++) {
              const pos = y * size + x;
              if (cleared[pos]) continue;
              const touchesCleared =
                cleared[pos - 1] ||
                cleared[pos + 1] ||
                cleared[pos - size] ||
                cleared[pos + size] ||
                cleared[pos - size - 1] ||
                cleared[pos - size + 1] ||
                cleared[pos + size - 1] ||
                cleared[pos + size + 1];
              if (!touchesCleared) continue;

              const idx = pos * 4;
              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const maxC = Math.max(r, g, b);
              const minC = Math.min(r, g, b);
              const avg = (r + g + b) / 3;
              if (avg >= avgMin && maxC - minC <= 48) {
                toClear.push(pos);
              }
            }
          }
          for (const pos of toClear) {
            cleared[pos] = 1;
            data[pos * 4 + 3] = 0;
          }
        }

        // Color-decontaminate remaining 1px outline edge so zero pale fringe appears on dark backdrops
        for (let y = 1; y < size - 1; y++) {
          for (let x = 1; x < size - 1; x++) {
            const pos = y * size + x;
            if (cleared[pos]) continue;
            const touchesCleared =
              cleared[pos - 1] ||
              cleared[pos + 1] ||
              cleared[pos - size] ||
              cleared[pos + size];
            if (!touchesCleared) continue;

            const idx = pos * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            const avg = (r + g + b) / 3;
            const spread = Math.max(r, g, b) - Math.min(r, g, b);
            if (avg > 90 && spread <= 52) {
              const t = Math.max(0, Math.min(1, (170 - avg) / 80));
              data[idx] = 22;
              data[idx + 1] = 53;
              data[idx + 2] = 77;
              data[idx + 3] = Math.round(data[idx + 3] * t * 0.8);
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);

        // Auto-crop tightly to visible mascot bounds so it appears large and crisp
        let minX = size;
        let minY = size;
        let maxX = 0;
        let maxY = 0;
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const alpha = data[(y * size + x) * 4 + 3];
            if (alpha > 18) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        if (maxX <= minX || maxY <= minY) {
          const fallbackUrl = canvas.toDataURL('image/png');
          cutoutCache.set(src, fallbackUrl);
          resolve(fallbackUrl);
          return;
        }

        const pad = 4;
        const cx = Math.max(0, minX - pad);
        const cy = Math.max(0, minY - pad);
        const cw = Math.min(size - cx, maxX - minX + 1 + pad * 2);
        const ch = Math.min(size - cy, maxY - minY + 1 + pad * 2);

        const out = document.createElement('canvas');
        out.width = cw;
        out.height = ch;
        const outCtx = out.getContext('2d');
        if (!outCtx) {
          reject(new Error('Output canvas context unavailable'));
          return;
        }
        outCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
        const dataUrl = out.toDataURL('image/png');
        cutoutCache.set(src, dataUrl);
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  }).finally(() => {
    cutoutPending.delete(src);
  });

  cutoutPending.set(src, promise);
  return promise;
}

function MascotFallbackSvg({
  mood,
  className,
  alt,
}: {
  mood: MascotMood;
  className: string;
  alt: string;
}) {
  const blush = mood === 'angry' ? '#fca5a5' : '#fda4af';

  let brows = (
    <path
      d="M 41 44 Q 46 41 51 43 M 69 43 Q 74 41 79 44"
      fill="none"
      stroke="#16354d"
      strokeWidth="2"
      strokeLinecap="round"
    />
  );
  let mouth = (
    <path
      d="M 54 63 Q 60 67 66 63"
      fill="none"
      stroke="#16354d"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  );
  let arms = (
    <path
      d="M 38 78 Q 28 88 29 98 Q 33 102 38 97 M 82 78 Q 92 88 91 98 Q 87 102 82 97"
      fill="#76d3b1"
      stroke="#16354d"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  );

  if (mood === 'happy') {
    mouth = (
      <path
        d="M 52 62 Q 60 70 68 62 Z"
        fill="#ffffff"
        stroke="#16354d"
        strokeWidth="2"
      />
    );
  } else if (mood === 'excited') {
    mouth = (
      <>
        <path d="M 52 60 Q 60 72 68 60 Z" fill="#16354d" />
        <path d="M 55 66 Q 60 63 65 66 Q 60 70 55 66 Z" fill="#fb7185" />
      </>
    );
    arms = (
      <path
        d="M 38 79 Q 22 72 20 62 Q 25 58 29 63 Q 33 70 39 74 M 82 79 Q 98 72 100 62 Q 95 58 91 63 Q 87 70 81 74"
        fill="#76d3b1"
        stroke="#16354d"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    );
  } else if (mood === 'angry') {
    brows = (
      <path
        d="M 40 42 L 52 47 M 80 42 L 68 47"
        fill="none"
        stroke="#16354d"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    );
    mouth = (
      <path
        d="M 53 66 Q 60 60 67 66"
        fill="none"
        stroke="#16354d"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    );
  } else if (mood === 'worried' || mood === 'shy') {
    brows = (
      <path
        d="M 40 46 Q 46 45 50 41 M 70 41 Q 74 45 80 46"
        fill="none"
        stroke="#16354d"
        strokeWidth="2"
        strokeLinecap="round"
      />
    );
    mouth = (
      <path
        d="M 53 64 Q 56 61 60 63 Q 64 61 67 64"
        fill="none"
        stroke="#16354d"
        strokeWidth="2"
        strokeLinecap="round"
      />
    );
  }

  return (
    <svg
      viewBox="16 14 88 112"
      className={`select-none ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={alt}
    >
      <path
        d="M 44 108 L 43 119 Q 43 123 50 122 Q 55 122 55 117 L 55 108 Z M 65 108 L 65 117 Q 65 122 70 122 Q 77 123 77 119 L 76 108 Z"
        fill="#63c7b2"
        stroke="#16354d"
        strokeWidth="2.2"
      />
      {arms}
      <path
        d="M 38 75 L 82 75 L 87 110 Q 60 113 33 110 Z"
        fill="#ffffff"
        stroke="#16354d"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <polygon
        points="52,75 68,75 60,87"
        fill="#a7f3d0"
        stroke="#16354d"
        strokeWidth="1.8"
      />
      <line x1="60" y1="87" x2="60" y2="111" stroke="#16354d" strokeWidth="1.8" />
      <circle cx="60" cy="48" r="30" fill="#5ec99a" stroke="#16354d" strokeWidth="2.5" />
      <path
        d="M 60 36 C 53 28, 36 32, 35 48 C 34 62, 46 72, 60 72 C 74 72, 86 62, 85 48 C 84 32, 67 28, 60 36 Z"
        fill="#e6f9df"
        stroke="#16354d"
        strokeWidth="1.8"
      />
      <ellipse cx="42" cy="60" rx="4.5" ry="2.5" fill={blush} opacity="0.85" />
      <ellipse cx="78" cy="60" rx="4.5" ry="2.5" fill={blush} opacity="0.85" />
      {brows}
      <circle cx="46" cy="52" r="6" fill="#16354d" />
      <circle cx="44.5" cy="50" r="2" fill="#ffffff" />
      <circle cx="74" cy="52" r="6" fill="#16354d" />
      <circle cx="72.5" cy="50" r="2" fill="#ffffff" />
      {mouth}
    </svg>
  );
}

export function MascotAvatar({
  mood = 'neutral',
  className = 'w-12 h-12',
  alt = '3BT1 Maskottchen',
}: MascotAvatarProps) {
  const src = MASCOT_IMAGES[mood] || MASCOT_IMAGES.neutral;
  const [cutoutSrc, setCutoutSrc] = useState<string | null>(
    () => cutoutCache.get(src) || null
  );

  useEffect(() => {
    let active = true;
    const cached = cutoutCache.get(src);
    if (cached) {
      setCutoutSrc(cached);
      return;
    }

    createTransparentCutout(src)
      .then((url) => {
        if (active) setCutoutSrc(url);
      })
      .catch(() => {
        if (active) setCutoutSrc(null);
      });

    return () => {
      active = false;
    };
  }, [src]);

  // Preload remaining moods silently so tour transitions are instant
  useEffect(() => {
    Object.values(MASCOT_IMAGES).forEach((url) => {
      if (!cutoutCache.has(url)) {
        void createTransparentCutout(url).catch(() => {});
      }
    });
  }, []);

  if (cutoutSrc) {
    return (
      <img
        src={cutoutSrc}
        alt={alt}
        className={`object-contain select-none ${className}`}
      />
    );
  }

  return <MascotFallbackSvg mood={mood} className={className} alt={alt} />;
}
