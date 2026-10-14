/** Wire contract from hmchurch frontend/src/lib/ozicApi.ts (2026-10-15).
 * These are compile-time types, not runtime validation or an implemented client.
 */
export interface OzicMessage {
  role: 'user' | 'model';
  content: string;
}

export interface OzicChatRequest {
  messages: OzicMessage[];
  sessionId?: string;
}

export interface OzicSource {
  title: string;
  source: string;
  url: string;
  category: string | null;
  startTime: number | null;
  endTime: number | null;
  similarity: number;
}

export type OzicStreamEvent =
  | { type: 'sources'; items: OzicSource[] }
  | { type: 'delta'; text: string }
  | { type: 'reset' }
  | { type: 'notebook'; id: string; ids?: string[] }
  | { type: 'done' }
  | { type: 'error'; message: string; code?: string };
