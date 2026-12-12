import React, { useMemo } from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { hexToRgba } from "../../truelove/types";
import { TRUELOVE_LUXURY_TOKENS } from "./tokens";

export type VoWordTiming = {
  text: string;
  startMs: number;
  endMs: number;
};

export type VoSegmentTiming = {
  durationMs: number;
  words: VoWordTiming[];
};

export type EditorialCaptionAct = {
  text?: string;
  startFrame: number;
  durationFrames: number;
  timing?: VoSegmentTiming | null;
};

export type EditorialCaptionBarProps = {
  acts: readonly EditorialCaptionAct[];
  show?: boolean;
  bottomPx?: number;
  highlightKeywords?: readonly string[];
};

type WordTimedChunk = {
  id: string;
  words: VoWordTiming[];
  chunkStartMs: number;
  chunkEndMs: number;
  isLastInAct: boolean;
};

const TAIL_BUFFER_MS = 180;

const DEFAULT_KEYWORDS = new Set([
  "truelove",
  "link",
  "link-nya",
  "rahasia",
  "hadiah",
  "mewah",
  "website",
  "interaktif",
  "eksklusif",
  "musik",
  "terharu",
  "kejutan",
  "spesial",
  "kenangan",
  "favorit",
  "surat",
  "foto",
  "foto-foto",
]);

function normalizeWordForMatch(word: string): string {
  return word.toLowerCase().replace(/[^a-z0-9-]+/g, "");
}

function endsClause(word: string): boolean {
  return /(?:\.{3}|[.,!?;:—–])$/.test(word.trim());
}

/** Kelompokkan array `VoWordTiming` menjadi frasa pendek 3–5 kata dengan `[chunkStartMs, chunkEndMs]` eksak */
function groupTimedWordsIntoChunks(
  words: readonly VoWordTiming[],
  actIdx: number
): WordTimedChunk[] {
  if (!words || words.length === 0) return [];

  // Pecah pada batas tanda baca atau jeda antar-kata > 320ms, lalu seimbangkan 3–5 kata per layar
  const groups: VoWordTiming[][] = [];
  let buf: VoWordTiming[] = [];

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = buf[buf.length - 1];
    const gapMs = prev ? w.startMs - prev.endMs : 0;

    if (buf.length >= 3 && gapMs >= 320) {
      groups.push(buf);
      buf = [w];
      continue;
    }

    buf.push(w);

    const isClauseEnd = endsClause(w.text);
    const remaining = words.length - 1 - i;

    if (buf.length >= 5) {
      groups.push(buf);
      buf = [];
    } else if (isClauseEnd && buf.length >= 3) {
      groups.push(buf);
      buf = [];
    } else if (buf.length === 4 && remaining >= 3) {
      groups.push(buf);
      buf = [];
    }
  }
  if (buf.length > 0) {
    groups.push(buf);
  }

  // Hindari grup terakhir "yatim" 1–2 kata dengan menggabungkan atau menyeimbangkan 2 grup terakhir
  if (groups.length >= 2) {
    const last = groups[groups.length - 1];
    const prev = groups[groups.length - 2];
    if (last.length <= 2) {
      if (prev.length + last.length <= 5) {
        groups[groups.length - 2] = [...prev, ...last];
        groups.pop();
      } else if (prev.length >= 4) {
        const moved = prev.pop()!;
        last.unshift(moved);
      }
    }
  }

  return groups.map((grp, idx) => ({
    id: `act${actIdx}-c${idx}`,
    words: grp,
    chunkStartMs: grp[0].startMs,
    chunkEndMs: grp[grp.length - 1].endMs,
    isLastInAct: idx === groups.length - 1,
  }));
}

/** Fallback estimasi proporsional jika timing dari edge-tts belum tersedia */
function buildFallbackWordsFromText(
  rawText: string,
  durationFrames: number,
  fps: number
): VoWordTiming[] {
  const cleaned = String(rawText ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned || durationFrames <= 4) return [];

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const usableMs = Math.max(400, ((durationFrames - 4) / fps) * 1000);
  const weights = tokens.map((tok) => {
    const base = Math.max(2.2, tok.replace(/[^a-zA-Z0-9]+/g, "").length + 1.4);
    if (tok.endsWith("...")) return base + 4.0;
    if (/[.!?]$/.test(tok)) return base + 3.2;
    if (/[,;:—]$/.test(tok)) return base + 1.8;
    return base;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;

  const words: VoWordTiming[] = [];
  let cursor = 0;
  tokens.forEach((tok, idx) => {
    const span = (weights[idx] / totalWeight) * usableMs;
    const startMs = Math.round(cursor);
    const endMs = Math.round(idx === tokens.length - 1 ? usableMs : cursor + span);
    words.push({ text: tok, startMs, endMs: Math.max(startMs + 50, endMs) });
    cursor += span;
  });
  return words;
}

/**
 * Auto-Captions Editorial Mewah tersinkron 100% presisi ke `VoSegmentTiming` (WordBoundary `edge-tts`).
 * - Murni API Remotion (`useCurrentFrame`, `useVideoConfig`, `spring`, `interpolate`), 0 framer-motion.
 * - Menggunakan `elapsedMs = ((frame - fromFrame) / fps) * 1000` dengan buffer akhir ~180ms
 *   dan langsung hilang begitu ucapan babak selesai agar tidak menumpuk ke babak berikutnya.
 * - Highlight kata aktif `Champagne Gold (#E6C78B)` + penekanan skala halus saat `elapsedMs` berada
 *   di `[word.startMs, word.endMs]`.
 */
export const EditorialCaptionBar: React.FC<EditorialCaptionBarProps> = ({
  acts,
  show = true,
  bottomPx = 350,
  highlightKeywords,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { colors, fonts } = TRUELOVE_LUXURY_TOKENS;

  const keywordSet = useMemo(() => {
    const set = new Set<string>(DEFAULT_KEYWORDS);
    if (highlightKeywords) {
      for (const kw of highlightKeywords) {
        set.add(normalizeWordForMatch(kw));
      }
    }
    return set;
  }, [highlightKeywords]);

  const preparedActs = useMemo(() => {
    return acts.map((act, idx) => {
      const hasValidTiming = Boolean(
        act.timing &&
          Array.isArray(act.timing.words) &&
          act.timing.words.length > 0
      );
      const words = hasValidTiming
        ? act.timing!.words
        : buildFallbackWordsFromText(act.text ?? "", act.durationFrames, fps);
      const chunks = groupTimedWordsIntoChunks(words, idx);
      const maxSlotMs = (act.durationFrames / fps) * 1000;
      const speechEndMs =
        hasValidTiming && act.timing!.durationMs > 0
          ? Math.min(maxSlotMs, act.timing!.durationMs)
          : chunks.length > 0
            ? Math.min(maxSlotMs, chunks[chunks.length - 1].chunkEndMs)
            : 0;
      return {
        startFrame: act.startFrame,
        endFrame: act.startFrame + act.durationFrames,
        maxSlotMs,
        speechEndMs,
        chunks,
      };
    });
  }, [acts, fps]);

  if (!show) return null;

  // Cari tepat 1 babak & 1 frasa aktif berdasarkan elapsedMs
  let activeChunk: WordTimedChunk | null = null;
  let activeElapsedMs = 0;
  let activeVisibleEndMs = 0;
  let activeActStartFrame = 0;

  for (const act of preparedActs) {
    if (frame < act.startFrame || frame >= act.endFrame) continue;
    if (act.chunks.length === 0) continue;

    const elapsedMs = ((frame - act.startFrame) / fps) * 1000;
    const actCutoffMs = Math.min(act.maxSlotMs - 34, act.speechEndMs + TAIL_BUFFER_MS);
    if (elapsedMs > actCutoffMs) continue;

    for (let cIdx = 0; cIdx < act.chunks.length; cIdx++) {
      const chunk = act.chunks[cIdx];
      const nextChunk = act.chunks[cIdx + 1];
      const visStartMs = Math.max(0, chunk.chunkStartMs - 40);
      const rawEndWithTail = chunk.chunkEndMs + TAIL_BUFFER_MS;
      const visEndMs = nextChunk
        ? Math.min(rawEndWithTail, nextChunk.chunkStartMs - 20)
        : Math.min(rawEndWithTail, actCutoffMs);

      if (elapsedMs >= visStartMs && elapsedMs <= visEndMs) {
        activeChunk = chunk;
        activeElapsedMs = elapsedMs;
        activeVisibleEndMs = visEndMs;
        activeActStartFrame = act.startFrame;
        break;
      }
    }
    if (activeChunk) break;
  }

  if (!activeChunk) return null;

  const chunkStartFrame =
    activeActStartFrame + Math.floor((Math.max(0, activeChunk.chunkStartMs - 40) / 1000) * fps);
  const localFramesSinceChunkStart = Math.max(0, frame - chunkStartFrame);
  const remainingMs = Math.max(0, activeVisibleEndMs - activeElapsedMs);

  const enterSpring = spring({
    frame: localFramesSinceChunkStart,
    fps,
    config: { damping: 16, stiffness: 220, mass: 0.7 },
  });
  const fadeIn = interpolate(localFramesSinceChunkStart, [0, 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(remainingMs, [0, 120], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = fadeIn * fadeOut;
  const translateY = interpolate(enterSpring, [0, 1], [16, 0]);
  const pillScale = interpolate(enterSpring, [0, 1], [0.96, 1]);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: bottomPx,
        display: "flex",
        justifyContent: "center",
        paddingLeft: 148,
        paddingRight: 148,
        pointerEvents: "none",
        zIndex: 42,
      }}
    >
      <div
        style={{
          maxWidth: 784,
          padding: "16px 32px",
          borderRadius: 28,
          backgroundColor: "rgba(9, 7, 12, 0.78)",
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          border: `1.5px solid ${hexToRgba(colors.champagneGold, 0.44)}`,
          boxShadow: `0 18px 42px rgba(0, 0, 0, 0.52), inset 0 1px 0 ${hexToRgba(colors.softRosePearl, 0.14)}`,
          textAlign: "center",
          opacity,
          transform: `translateY(${translateY.toFixed(1)}px) scale(${pillScale.toFixed(4)})`,
        }}
      >
        <div
          style={{
            fontFamily: fonts.cleanSans,
            fontSize: 36,
            fontWeight: 700,
            lineHeight: 1.34,
            letterSpacing: "0.005em",
            color: "#FAF6F2",
          }}
        >
          {activeChunk.words.map((word, idx) => {
            const isSpeaking =
              activeElapsedMs >= word.startMs - 25 &&
              activeElapsedMs <= word.endMs + 45;
            const isKeyword = keywordSet.has(normalizeWordForMatch(word.text));
            const useGold = isSpeaking || isKeyword;
            const wordScale = isSpeaking
              ? interpolate(
                  activeElapsedMs,
                  [
                    word.startMs - 25,
                    word.startMs + Math.min(80, Math.max(30, (word.endMs - word.startMs) * 0.4)),
                    word.endMs + 45,
                  ],
                  [1, 1.08, 1.02],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
                )
              : 1;

            return (
              <React.Fragment key={`${word.text}-${word.startMs}-${idx}`}>
                <span
                  style={{
                    display: "inline-block",
                    color: useGold ? colors.champagneGold : "#FAF6F2",
                    transform: `scale(${wordScale.toFixed(4)})`,
                    textShadow: isSpeaking
                      ? `0 0 20px ${hexToRgba(colors.champagneGold, 0.62)}`
                      : "none",
                  }}
                >
                  {word.text}
                </span>
                {idx < activeChunk.words.length - 1 ? " " : ""}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
