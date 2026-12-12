#!/usr/bin/env node
/**
 * Generator 8 Organic Foley Sound Effects (SFX) lokal murni Node.js tanpa dependensi eksternal.
 * Menghasilkan file PCM WAV 44.1kHz 16-bit stereo berkarakter foley natural ke:
 *   video-studio/public/audio/sfx/
 * Serta memperbarui manifest resolusi `.mp3` (prioritas custom user) vs `.wav` bawaan di:
 *   video-studio/src/remotion/motion/sfx-manifest.json
 *
 * 8 File Foley yang didukung:
 *   1. phone-vibrate.wav     (~0.52s) — Getaran HP di meja kayu (145Hz terputus 2 pulsa)
 *   2. notif-chime.wav       (~0.55s) — Lonceng akustik lembut 2 ketukan G5 -> D6
 *   3. tap-click.wav         (~0.07s) — Sentuhan jari lembut di kaca layar
 *   4. paper-envelope.wav    (~0.48s) — Desis kertas katun & lipatan amplop dibuka
 *   5. camera-shutter.wav    (~0.16s) — Jepretan mekanis rana kamera polaroid
 *   6. pop-card.wav          (~0.11s) — Pop ringan organik bernada naik (kartu/bubble/pill)
 *   7. whoosh-transition.wav (~0.38s) — Sapuan angin terfilter kurva bell-curve stereo
 *   8. bass-drop-shimmer.wav (~1.25s) — Sub-bass drop hangat + kilau akor Mayor-9 romantis
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_DIR = path.resolve(ROOT_DIR, 'video-studio/public/audio/sfx');
const MANIFEST_PATH = path.resolve(ROOT_DIR, 'video-studio/src/remotion/motion/sfx-manifest.json');

const SAMPLE_RATE = 44100;
const CHANNELS = 2;
const BITS_PER_SAMPLE = 16;

export const ORGANIC_SFX_KEYS = [
  'phone-vibrate',
  'notif-chime',
  'tap-click',
  'paper-envelope',
  'camera-shutter',
  'pop-card',
  'whoosh-transition',
  'bass-drop-shimmer',
];

/** PRNG deterministik Mulberry32 agar hasil WAV 100% reproducible */
function createDeterministicRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

function finalizeStereo(left, right, targetPeak = 0.86) {
  const n = left.length;
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const aL = Math.abs(left[i]);
    const aR = Math.abs(right[i]);
    if (aL > peak) peak = aL;
    if (aR > peak) peak = aR;
  }
  const gain = peak > 1e-6 ? targetPeak / peak : 1;
  const edgeFade = Math.min(Math.floor(SAMPLE_RATE * 0.004), Math.floor(n / 6));

  for (let i = 0; i < n; i++) {
    let env = 1;
    if (i < edgeFade) {
      env = i / edgeFade;
    } else if (i > n - 1 - edgeFade) {
      env = (n - 1 - i) / edgeFade;
    }
    left[i] = clamp(left[i] * gain * env, -0.99, 0.99);
    right[i] = clamp(right[i] * gain * env, -0.99, 0.99);
  }
  return { left, right };
}

function writeStereoWav(filePath, left, right) {
  const numFrames = left.length;
  const blockAlign = CHANNELS * (BITS_PER_SAMPLE / 8);
  const byteRate = SAMPLE_RATE * blockAlign;
  const dataSize = numFrames * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8, 'ascii');
  buffer.write('fmt ', 12, 'ascii');
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(CHANNELS, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(BITS_PER_SAMPLE, 34);
  buffer.write('data', 36, 'ascii');
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const sL = Math.round(clamp(left[i], -1, 1) * 32767);
    const sR = Math.round(clamp(right[i], -1, 1) * 32767);
    buffer.writeInt16LE(sL, offset);
    buffer.writeInt16LE(sR, offset + 2);
    offset += 4;
  }

  fs.writeFileSync(filePath, buffer);
  return buffer.length;
}

/* ---------- 1. phone-vibrate.wav (~0.52s): 145Hz wood-table double buzz ---------- */
function synthPhoneVibrate() {
  const duration = 0.52;
  const n = Math.round(duration * SAMPLE_RATE);
  const left = new Float64Array(n);
  const right = new Float64Array(n);
  const rng = createDeterministicRng(145001);

  const pulses = [
    { start: 0.01, end: 0.185 },
    { start: 0.265, end: 0.465 },
  ];

  let lpNoise = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let pulseEnv = 0;
    for (const p of pulses) {
      if (t >= p.start && t <= p.end) {
        const len = p.end - p.start;
        const u = (t - p.start) / len;
        const atk = Math.min(1, (t - p.start) / 0.016);
        const rel = Math.min(1, (p.end - t) / 0.024);
        const motorRamp = 0.85 + 0.15 * Math.sin(Math.PI * u);
        pulseEnv = Math.max(pulseEnv, atk * rel * motorRamp);
      }
    }

    const white = rng() * 2 - 1;
    lpNoise = lpNoise * 0.91 + white * 0.09; // kayu meja bergetar halus

    const w = 2 * Math.PI * 145 * t;
    const buzz =
      Math.sin(w) * 0.72 +
      Math.sin(w * 2 + 0.4) * 0.26 +
      Math.sin(w * 3) * 0.12 +
      Math.sin(2 * Math.PI * 72.5 * t) * 0.22;
    const rattle = lpNoise * 0.48 * (0.65 + 0.35 * Math.sin(2 * Math.PI * 29 * t));

    const sample = (buzz + rattle) * pulseEnv;
    left[i] = sample * 0.96;
    right[i] = (sample + lpNoise * 0.06 * pulseEnv) * 1.0;
  }
  return finalizeStereo(left, right, 0.78);
}

/* ---------- 2. notif-chime.wav (~0.55s): warm acoustic celesta G5 -> D6 ---------- */
function synthNotifChime() {
  const duration = 0.55;
  const n = Math.round(duration * SAMPLE_RATE);
  const left = new Float64Array(n);
  const right = new Float64Array(n);
  const rng = createDeterministicRng(783992);

  const notes = [
    { start: 0.0, freq: 783.99, amp: 0.72, decay: 7.2, pan: -0.14 }, // G5
    { start: 0.125, freq: 1174.66, amp: 0.88, decay: 5.9, pan: 0.14 }, // D6
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let l = 0;
    let r = 0;
    const microNoise = (rng() * 2 - 1) * 0.06;
    for (const note of notes) {
      const dt = t - note.start;
      if (dt < 0) continue;
      const attack = Math.min(1, dt / 0.005);
      const env = attack * Math.exp(-note.decay * dt);
      const mallet = Math.exp(-210 * dt) * microNoise;
      const w = 2 * Math.PI * note.freq * dt;
      const sig =
        (Math.sin(w) +
          0.2 * Math.sin(w * 2) * Math.exp(-3.8 * dt) +
          0.06 * Math.sin(w * 3.01) * Math.exp(-6.5 * dt) +
          mallet) *
        env *
        note.amp;
      const gL = Math.cos(((note.pan + 1) * Math.PI) / 4);
      const gR = Math.sin(((note.pan + 1) * Math.PI) / 4);
      l += sig * gL;
      r += sig * gR;
    }
    left[i] = l;
    right[i] = r;
  }
  return finalizeStereo(left, right, 0.82);
}

/* ---------- 3. tap-click.wav (~0.07s): organic finger-on-glass tap ---------- */
function synthTapClick() {
  const duration = 0.07;
  const n = Math.round(duration * SAMPLE_RATE);
  const left = new Float64Array(n);
  const right = new Float64Array(n);
  const rng = createDeterministicRng(580160);

  let phase = 0;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const sweep = clamp(t / 0.042, 0, 1);
    const freq = 520 * Math.pow(145 / 520, sweep);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;

    const white = rng() * 2 - 1;
    lp = lp * 0.7 + white * 0.3;

    const attack = Math.min(1, t / 0.0018);
    const body = Math.sin(phase) * attack * Math.exp(-62 * t) * 0.85;
    const skinTap = lp * attack * Math.exp(-240 * t) * 0.45;
    const sample = body + skinTap;

    left[i] = sample;
    right[i] = sample;
  }
  return finalizeStereo(left, right, 0.84);
}

/* ---------- 4. paper-envelope.wav (~0.48s): cotton paper rustle & flap open ---------- */
function synthPaperEnvelope() {
  const duration = 0.48;
  const n = Math.round(duration * SAMPLE_RATE);
  const left = new Float64Array(n);
  const right = new Float64Array(n);
  const rng = createDeterministicRng(481209);

  let lowL = 0;
  let bandL = 0;
  let lowR = 0;
  let bandR = 0;
  let fiberLp = 0;

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const u = i / (n - 1);

    // Dua fase alami: gesekan pembukaan segel (0.02-0.20s) + lipatan kertas terbuka (0.18-0.44s)
    const slideEnv =
      Math.exp(-Math.pow((t - 0.11) / 0.068, 2)) * 0.78 +
      Math.exp(-Math.pow((t - 0.29) / 0.095, 2)) * 0.92;
    const microCrinkle = 0.78 + 0.22 * Math.sin(2 * Math.PI * 38 * t + Math.sin(t * 21) * 2);

    // Bandpass tinggi untuk tekstur serat kertas (1600Hz -> 3600Hz -> 1400Hz)
    const fc = 1550 + 2100 * Math.sin(Math.PI * clamp(u * 1.05, 0, 1));
    const fCoeff = clamp(2 * Math.sin((Math.PI * fc) / SAMPLE_RATE), 0.05, 0.72);
    const q = 0.7;

    const nL = rng() * 2 - 1;
    const nR = rng() * 2 - 1;

    const highL = nL - lowL - q * bandL;
    bandL += fCoeff * highL;
    lowL += fCoeff * bandL;

    const highR = nR - lowR - q * bandR;
    bandR += fCoeff * highR;
    lowR += fCoeff * bandR;

    // Sedikit bodi kertas hangat di 260Hz
    fiberLp = fiberLp * 0.94 + ((nL + nR) * 0.5) * 0.06;

    const env = slideEnv * microCrinkle;
    left[i] = (bandL * 0.72 + highL * 0.16 + fiberLp * 0.45) * env;
    right[i] = (bandR * 0.72 + highR * 0.16 + fiberLp * 0.45) * env;
  }
  return finalizeStereo(left, right, 0.8);
}

/* ---------- 5. camera-shutter.wav (~0.16s): mechanical mirror & shutter snap ---------- */
function synthCameraShutter() {
  const duration = 0.16;
  const n = Math.round(duration * SAMPLE_RATE);
  const left = new Float64Array(n);
  const right = new Float64Array(n);
  const rng = createDeterministicRng(160350);

  let hpPrev = 0;
  let band1 = 0;
  let low1 = 0;

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const white = rng() * 2 - 1;
    const hp = white - hpPrev * 0.86;
    hpPrev = white;

    // Resonansi mekanis metal ~2.8kHz
    const fCoeff = clamp(2 * Math.sin((Math.PI * 2850) / SAMPLE_RATE), 0.05, 0.7);
    const hi = white - low1 - 0.55 * band1;
    band1 += fCoeff * hi;
    low1 += fCoeff * band1;

    // Klik 1 (0ms): mirror flip + daun rana buka
    const click1 = Math.exp(-175 * t) * (hp * 0.78 + band1 * 0.65);
    const body1 = Math.sin(2 * Math.PI * 210 * t) * Math.exp(-85 * t) * 0.52;

    // Klik 2 (42ms): daun rana tutup + mekanik latch
    let click2 = 0;
    let body2 = 0;
    if (t >= 0.042) {
      const dt = t - 0.042;
      click2 = Math.exp(-145 * dt) * (hp * 0.62 + band1 * 0.78);
      body2 = Math.sin(2 * Math.PI * 175 * dt) * Math.exp(-70 * dt) * 0.44;
    }

    const s = click1 + body1 + click2 + body2;
    left[i] = s * 0.97;
    right[i] = (s + band1 * 0.08 * Math.exp(-90 * t)) * 1.0;
  }
  return finalizeStereo(left, right, 0.85);
}

/* ---------- 6. pop-card.wav (~0.11s): soft organic rising UI pop ---------- */
function synthPopCard() {
  const duration = 0.11;
  const n = Math.round(duration * SAMPLE_RATE);
  const left = new Float64Array(n);
  const right = new Float64Array(n);
  const rng = createDeterministicRng(240540);

  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const p = clamp(t / 0.085, 0, 1);
    const eased = 1 - Math.pow(1 - p, 2.2);
    const freq = 225 + (510 - 225) * eased;
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;

    const attack = Math.min(1, t / 0.005);
    const env = attack * Math.exp(-30 * t);
    const air = (rng() * 2 - 1) * Math.exp(-180 * t) * 0.09;
    const sample = (Math.sin(phase) + 0.14 * Math.sin(phase * 2) + air) * env;

    left[i] = sample;
    right[i] = sample;
  }
  return finalizeStereo(left, right, 0.82);
}

/* ---------- 7. whoosh-transition.wav (~0.38s): silky organic air sweep ---------- */
function synthWhooshTransition() {
  const duration = 0.38;
  const n = Math.round(duration * SAMPLE_RATE);
  const left = new Float64Array(n);
  const right = new Float64Array(n);
  const rng = createDeterministicRng(20261207);

  let lowL = 0;
  let bandL = 0;
  let lowR = 0;
  let bandR = 0;

  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const bell = Math.sin(Math.PI * u) ** 2;
    const fc = 220 + 1180 * Math.sin(Math.PI * Math.pow(u, 0.82));
    const fCoeff = clamp(2 * Math.sin((Math.PI * fc) / SAMPLE_RATE), 0.01, 0.62);
    const q = 0.58;

    const noiseL = rng() * 2 - 1;
    const noiseR = rng() * 2 - 1;

    const highL = noiseL - lowL - q * bandL;
    bandL += fCoeff * highL;
    lowL += fCoeff * bandL;

    const highR = noiseR - lowR - q * bandR;
    bandR += fCoeff * highR;
    lowR += fCoeff * bandR;

    const sub = Math.sin(2 * Math.PI * (88 + 64 * bell) * (i / SAMPLE_RATE)) * 0.16 * bell;
    const pan = -0.32 + 0.64 * u;
    const gL = Math.cos(((pan + 1) * Math.PI) / 4);
    const gR = Math.sin(((pan + 1) * Math.PI) / 4);

    left[i] = (bandL * 0.82 + lowL * 0.28 + sub) * bell * gL;
    right[i] = (bandR * 0.82 + lowR * 0.28 + sub) * bell * gR;
  }
  return finalizeStereo(left, right, 0.78);
}

/* ---------- 8. bass-drop-shimmer.wav (~1.25s): sub-bass drop + warm Major-9 shimmer ---------- */
function synthBassDropShimmer() {
  const duration = 1.25;
  const n = Math.round(duration * SAMPLE_RATE);
  const left = new Float64Array(n);
  const right = new Float64Array(n);

  const voices = [
    { start: 0.02, freq: 523.25, amp: 0.34, decay: 2.3, pan: -0.34, shimmerHz: 4.4 }, // C5
    { start: 0.055, freq: 659.25, amp: 0.3, decay: 2.5, pan: 0.3, shimmerHz: 5.1 }, // E5
    { start: 0.09, freq: 783.99, amp: 0.32, decay: 2.6, pan: -0.2, shimmerHz: 5.7 }, // G5
    { start: 0.125, freq: 987.77, amp: 0.26, decay: 2.8, pan: 0.38, shimmerHz: 6.3 }, // B5
    { start: 0.16, freq: 1174.66, amp: 0.3, decay: 2.4, pan: -0.4, shimmerHz: 4.9 }, // D6 (9th)
    { start: 0.205, freq: 1567.98, amp: 0.18, decay: 3.1, pan: 0.22, shimmerHz: 7.0 }, // G6
  ];

  let subPhase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;

    // Silky cinematic sub-bass drop (96Hz -> 44Hz)
    const subFreq = 44 + 52 * Math.exp(-5.5 * t);
    subPhase += (2 * Math.PI * subFreq) / SAMPLE_RATE;
    const subAtk = Math.min(1, t / 0.015);
    const subBody = Math.sin(subPhase) * subAtk * Math.exp(-2.8 * t) * 0.68;

    let l = subBody;
    let r = subBody;
    for (const v of voices) {
      const dt = t - v.start;
      if (dt < 0) continue;
      const attack = Math.min(1, dt / 0.036);
      const decayEnv = Math.exp(-v.decay * dt);
      const shimmer = 0.85 + 0.15 * Math.sin(2 * Math.PI * v.shimmerHz * dt);
      const wL = 2 * Math.PI * (v.freq * 0.9988) * dt;
      const wR = 2 * Math.PI * (v.freq * 1.0012) * dt;
      const toneL = Math.sin(wL) + 0.15 * Math.sin(wL * 2) * Math.exp(-4.0 * dt);
      const toneR = Math.sin(wR) + 0.15 * Math.sin(wR * 2) * Math.exp(-4.0 * dt);

      const env = attack * decayEnv * shimmer * v.amp;
      const gL = Math.cos(((v.pan + 1) * Math.PI) / 4);
      const gR = Math.sin(((v.pan + 1) * Math.PI) / 4);

      l += toneL * env * gL;
      r += toneR * env * gR;
    }

    const tailFade = t > duration - 0.14 ? clamp((duration - t) / 0.14, 0, 1) : 1;
    left[i] = l * tailFade;
    right[i] = r * tailFade;
  }
  return finalizeStereo(left, right, 0.86);
}

export function syncSfxManifest(outputDir = OUTPUT_DIR, manifestPath = MANIFEST_PATH) {
  const manifest = {};
  for (const key of ORGANIC_SFX_KEYS) {
    const customMp3 = path.join(outputDir, `${key}.mp3`);
    const hasCustomMp3 = fs.existsSync(customMp3) && fs.statSync(customMp3).size > 256;
    manifest[key] = hasCustomMp3 ? 'mp3' : 'wav';
  }
  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  const nextRaw = `${JSON.stringify(manifest, null, 2)}\n`;
  const prevRaw = fs.existsSync(manifestPath) ? fs.readFileSync(manifestPath, 'utf8') : '';
  if (nextRaw !== prevRaw) {
    fs.writeFileSync(manifestPath, nextRaw, 'utf8');
  }
  return manifest;
}

function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const specs = [
    { key: 'phone-vibrate', synth: synthPhoneVibrate },
    { key: 'notif-chime', synth: synthNotifChime },
    { key: 'tap-click', synth: synthTapClick },
    { key: 'paper-envelope', synth: synthPaperEnvelope },
    { key: 'camera-shutter', synth: synthCameraShutter },
    { key: 'pop-card', synth: synthPopCard },
    { key: 'whoosh-transition', synth: synthWhooshTransition },
    { key: 'bass-drop-shimmer', synth: synthBassDropShimmer },
  ];

  console.log(`[TRUELOVE Foley SFX] Generating 8 Organic PCM WAV (44.1kHz 16-bit stereo) -> ${OUTPUT_DIR}`);
  for (const item of specs) {
    const { left, right } = item.synth();
    const outPath = path.join(OUTPUT_DIR, `${item.key}.wav`);
    const bytes = writeStereoWav(outPath, left, right);
    const dur = (left.length / SAMPLE_RATE).toFixed(2);
    console.log(`  ✓ ${item.key}.wav (${dur}s, ${bytes} bytes)`);
  }

  const manifest = syncSfxManifest(OUTPUT_DIR, MANIFEST_PATH);
  console.log(`[TRUELOVE Foley SFX] Manifest diperbarui -> ${MANIFEST_PATH}`, manifest);
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCli) {
  main();
}
