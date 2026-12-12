import type { ViteDevServer } from 'vite';

export interface GeminiCallOptions {
  fetchImpl?: typeof fetch;
  fallbackModel?: string;
  retryDelaysMs?: readonly number[];
  timeoutMs?: number;
}

export type GeminiApiCaller = (
  apiKey: string,
  model: string,
  payload: Record<string, unknown>,
  options?: GeminiCallOptions,
) => Promise<Record<string, unknown>>;

export function attachLocalApiMiddleware(
  server: ViteDevServer,
  getEnv?: () => Record<string, string>,
  geminiCaller?: GeminiApiCaller,
): void;
export function assertAllowedWritePath(rootDir: string, candidatePath: string): string;
export function renderAgentsMarkdownBlock(agents: Record<string, unknown>[]): string;
export function syncGeminiAgentsSection(rootDir: string, agents: Record<string, unknown>[]): boolean;
export function loadTrueloveCatalog(webPath: string): Record<string, unknown>;
export function readTemplateDeepContext(webPath: string, templateIds?: string[]): { deepReadTemplates: string[]; contextText: string };
export function syncCatalogMetricsToLaporan(rootDir: string, catalog: Record<string, unknown>): boolean;
export function getCatalogStatusPayload(
  rootDir: string,
  env?: Record<string, string>,
  options?: { syncLaporan?: boolean },
): Record<string, unknown>;
export function processAgentsAction(rootDir: string, payload: Record<string, unknown>): Record<string, unknown>;
export function processDecisionAction(
  rootDir: string,
  payload: Record<string, unknown>,
  env?: Record<string, string>,
): Promise<Record<string, unknown>>;
export function processExecuteAction(
  rootDir: string,
  payload: Record<string, unknown>,
  env?: Record<string, string>,
): Promise<Record<string, unknown>>;
export function processReviseWithAiAction(
  rootDir: string,
  payload: Record<string, unknown>,
  env?: Record<string, string>,
): Promise<Record<string, unknown>>;
