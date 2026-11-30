import type { ViteDevServer } from 'vite';

export function attachLocalApiMiddleware(server: ViteDevServer, getEnv?: () => Record<string, string>): void;
export function assertAllowedWritePath(rootDir: string, candidatePath: string): string;
export function renderAgentsMarkdownBlock(agents: Record<string, unknown>[]): string;
export function syncGeminiAgentsSection(rootDir: string, agents: Record<string, unknown>[]): boolean;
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
