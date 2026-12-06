/** Wire contract from hmchurch frontend/src/lib/ozicApi.ts (2026-10-15).
 * Runtime validation lives in protocol.ts; transport lives in stream.ts.
 */
export interface OzicAttachedImage {
  data: string; // base64 encoded
  mimeType: string;
  uri?: string;
}

export type OzicRole = 'user' | 'model';

export interface OzicMessage {
  role: OzicRole;
  content: string;
  image?: OzicAttachedImage;
  images?: OzicAttachedImage[];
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
