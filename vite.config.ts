import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { attachLocalApiMiddleware, type GeminiCallOptions } from './scripts/local-api.mjs';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.7-flash';
export const BUILTIN_FALLBACK_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-flash-lite-latest',
  'gemini-3.8-flash',
] as const;

const RETRYABLE_SAME_MODEL_STATUSES = new Set([503, 429]);
const FALLBACK_TRIGGER_STATUSES = new Set([503, 429, 404, 504]);
const DEFAULT_RETRY_DELAYS_MS = [2000];
const DEFAULT_REQUEST_TIMEOUT_MS = 25000;
const FLASH_MODELS_CACHE_TTL_MS = 10 * 60 * 1000;
const EXCLUDED_MODEL_RE =
  /-tts|-image|-transcribe|preview|2\.5|robotics|computer-use|lyria|deep-research|nano-banana|antigravity|gemma|omni|audio|live|embedding/i;

interface FlashModelsCache {
  fetchedAt: number;
  models: string[];
}

let cachedFlashModels: FlashModelsCache | null = null;

function stripWrappingQuotes(value: string): string {
  let s = String(value ?? '').trim();
  while (
    s.length >= 2 &&
    ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'")))
  ) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

function normalizeGeminiModel(rawModel: string): string {
  const cleaned = stripWrappingQuotes(rawModel) || DEFAULT_GEMINI_MODEL;
  // Pastikan tidak pernah menjadi models/models/... atau dobel prefix publishers/google/models/
  return cleaned.replace(/^(?:publishers\/google\/)?(?:models\/)+/i, '').replace(/^\/+|\/+$/g, '') || DEFAULT_GEMINI_MODEL;
}

function redactSecret(text: string, secret: string): string {
  if (!secret) return text;
  return text.split(secret).join('[REDACTED]');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTimeoutOrAbortError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return err.name === 'TimeoutError' || err.name === 'AbortError' || /timeout|aborted/i.test(err.message);
}

interface ParsedGoogleError {
  httpStatus: number;
  googleStatus: string;
  message: string;
  isTimeout?: boolean;
}

async function parseGoogleErrorResponse(res: Response, apiKey: string): Promise<ParsedGoogleError> {
  let rawText = '';
  try {
    rawText = await res.text();
  } catch {
    rawText = '';
  }

  let googleStatus = '';
  let message = '';

  if (rawText.trim()) {
    try {
      const parsed = JSON.parse(rawText) as
        | { error?: { status?: string; message?: string } }
        | Array<{ error?: { status?: string; message?: string } }>;
      const errObj = Array.isArray(parsed) ? parsed[0]?.error : parsed?.error;
      googleStatus = String(errObj?.status ?? '').trim();
      message = String(errObj?.message ?? '').trim();
    } catch {
      message = rawText.trim().slice(0, 400);
    }
  }

  if (!message) {
    message = res.statusText || `HTTP ${res.status}`;
  }

  return {
    httpStatus: res.status,
    googleStatus: redactSecret(googleStatus, apiKey),
    message: redactSecret(message, apiKey),
  };
}

export function isSafeTextFlashModel(modelId: string): boolean {
  if (!modelId || !/flash/i.test(modelId)) return false;
  return !EXCLUDED_MODEL_RE.test(modelId);
}

function buildModelQueue(primaryModel: string, fallbackModel: string): string[] {
  const ordered = [primaryModel, fallbackModel, ...BUILTIN_FALLBACK_MODELS];
  const seen = new Set<string>();
  const queue: string[] = [];
  for (const candidate of ordered) {
    if (!candidate) continue;
    const key = candidate.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    queue.push(candidate);
  }
  return queue;
}

async function lookupCachedSafeFlashModels(
  apiKey: string,
  triedModels: Set<string>,
  fetchImpl: typeof fetch,
): Promise<string[]> {
  const now = Date.now();
  if (!cachedFlashModels || now - cachedFlashModels.fetchedAt > FLASH_MODELS_CACHE_TTL_MS) {
    const listUrl = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
    try {
      const res = await fetchImpl(listUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
      };
      const safeIds = (data.models ?? [])
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => normalizeGeminiModel(m.name ?? ''))
        .filter((id) => isSafeTextFlashModel(id));

      cachedFlashModels = { fetchedAt: now, models: [...new Set(safeIds)] };
    } catch {
      return [];
    }
  }

  return cachedFlashModels.models.filter((id) => !triedModels.has(id.toLowerCase()));
}

async function attemptSingleModel(
  apiKey: string,
  model: string,
  payload: Record<string, unknown>,
  fetchImpl: typeof fetch,
  retryDelaysMs: readonly number[],
  timeoutMs: number,
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; err: ParsedGoogleError; shouldFallback: boolean }> {
  const encodedModel = encodeURIComponent(model);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const safeUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent`;

  let lastErr: ParsedGoogleError | null = null;
  const maxRetries = retryDelaysMs.length;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    let res: Response;
    try {
      res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      const timedOut = isTimeoutOrAbortError(err);
      const errMsg = redactSecret(err instanceof Error ? err.message : 'Koneksi bermasalah', apiKey);
      if (timedOut) {
        return {
          ok: false,
          shouldFallback: true,
          err: {
            httpStatus: 504,
            googleStatus: 'TIMEOUT',
            message: `Timeout (${Math.round(timeoutMs / 1000)} detik) pada model "${model}".`,
            isTimeout: true,
          },
        };
      }
      console.error('[TRUELOVE Local API] Network error pada Gemini Developer API', {
        endpoint: safeUrl,
        model,
        error: errMsg,
      });
      const outErr = new Error(`[${model}] Gagal menghubungi Google AI: ${errMsg}`) as Error & { statusCode?: number };
      outErr.statusCode = 502;
      throw outErr;
    }

    if (res.ok) {
      return { ok: true, data: (await res.json()) as Record<string, unknown> };
    }

    const parsedErr = await parseGoogleErrorResponse(res, apiKey);
    lastErr = parsedErr;

    if (RETRYABLE_SAME_MODEL_STATUSES.has(parsedErr.httpStatus) && attempt < maxRetries) {
      const delayMs = retryDelaysMs[attempt]!;
      console.warn(
        `[TRUELOVE Local API] Server sibuk (${parsedErr.httpStatus}) pada model "${model}", mencoba ulang ${attempt + 1}/${maxRetries} (${delayMs / 1000}s)...`,
      );
      await sleep(delayMs);
      continue;
    }

    const shouldFallback = FALLBACK_TRIGGER_STATUSES.has(parsedErr.httpStatus);
    if (!shouldFallback) {
      console.error('[TRUELOVE Local API] Gemini Developer API gagal', {
        endpoint: safeUrl,
        model,
        httpStatus: parsedErr.httpStatus,
        googleStatus: parsedErr.googleStatus || undefined,
        message: parsedErr.message,
      });
    }
    return { ok: false, err: parsedErr, shouldFallback };
  }

  return { ok: false, err: lastErr!, shouldFallback: FALLBACK_TRIGGER_STATUSES.has(lastErr!.httpStatus) };
}

function shortFailReason(err: ParsedGoogleError): string {
  if (err.isTimeout || err.httpStatus === 504) return 'timeout';
  if (err.httpStatus === 503) return 'sibuk (503)';
  if (err.httpStatus === 429) return 'rate limit (429)';
  if (err.httpStatus === 404) return 'tidak tersedia (404)';
  return `gagal (${err.httpStatus})`;
}

/**
 * Helper terpusat pemanggilan Gemini Developer API untuk seluruh endpoint AI:
 * - Fast-fail: maks. 1× retry (jeda 2 detik) per model dengan timeout 25 detik/request
 * - Fallback otomatis pada HTTP 503, 429, 404, maupun Timeout/AbortError
 * - Antrean model teks aman (anti-TTS & anti-Image): GEMINI_MODEL -> GEMINI_FALLBACK_MODEL -> daftar teks bawaan -> auto-lookup terfilter
 */
export async function callGeminiApi(
  rawApiKey: string,
  rawModel: string,
  payload: Record<string, unknown>,
  options: GeminiCallOptions = {},
): Promise<Record<string, unknown>> {
  const apiKey = stripWrappingQuotes(rawApiKey);
  const primaryModel = normalizeGeminiModel(rawModel);
  const fetchImpl = options.fetchImpl ?? fetch;
  const retryDelaysMs = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  const configuredFallback = options.fallbackModel ? normalizeGeminiModel(options.fallbackModel) : '';

  const queue = buildModelQueue(primaryModel, configuredFallback);
  const tried = new Set<string>();
  const failures: Array<{ model: string; err: ParsedGoogleError }> = [];
  let autoLookupDone = false;

  for (let i = 0; i < queue.length; i++) {
    const model = queue[i]!;
    tried.add(model.toLowerCase());

    const result = await attemptSingleModel(apiKey, model, payload, fetchImpl, retryDelaysMs, timeoutMs);
    if (result.ok) {
      const usedFallback = model.toLowerCase() !== primaryModel.toLowerCase();
      console.info(`[TRUELOVE Local API] Berhasil menggunakan model "${model}"${usedFallback ? ' (fallback)' : ''}.`);
      return { ...result.data, _usedModel: model, _usedFallback: usedFallback };
    }

    failures.push({ model, err: result.err });
    if (!result.shouldFallback) {
      break;
    }

    // Jika antrean bawaan habis dan error masih fallbackable, lakukan 1× auto-lookup terfilter (anti-TTS/Image)
    if (i === queue.length - 1 && !autoLookupDone) {
      autoLookupDone = true;
      const discovered = await lookupCachedSafeFlashModels(apiKey, tried, fetchImpl);
      if (discovered.length > 0) {
        queue.push(...discovered.slice(0, 2));
      }
    }

    const nextModel = queue[i + 1];
    if (nextModel) {
      console.warn(`[TRUELOVE Local API] Model "${model}" ${shortFailReason(result.err)}, beralih ke "${nextModel}"...`);
    }
  }

  const last = failures[failures.length - 1]!;
  const detailText = failures
    .map(
      (f) =>
        `[${f.model}] HTTP ${f.err.httpStatus}${f.err.googleStatus ? ` (${f.err.googleStatus})` : ''}: ${f.err.message}`,
    )
    .join(' | ');
  const finalError = new Error(detailText) as Error & { statusCode?: number };
  finalError.statusCode =
    last.err.httpStatus === 429 || last.err.httpStatus === 503 || last.err.httpStatus === 504
      ? last.err.httpStatus
      : last.err.httpStatus >= 400 && last.err.httpStatus < 500
        ? last.err.httpStatus
        : 502;
  throw finalError;
}

/** Hanya untuk reset cache saat unit testing. */
export function resetFlashModelsCache(): void {
  cachedFlashModels = null;
}

function localHqApiPlugin(mode: string): Plugin {
  return {
    name: 'truelove-local-hq-api',
    configureServer(server) {
      // Baca GEMINI_API_KEY, GEMINI_MODEL, GEMINI_FALLBACK_MODEL & TRUELOVE_WEB_PATH khusus sisi server Node.js.
      const readServerEnv = () => loadEnv(mode, server.config.root, '');
      attachLocalApiMiddleware(server, readServerEnv, callGeminiApi);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), localHqApiPlugin(mode)],
}));
