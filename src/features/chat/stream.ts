import { consumeNdjson, StreamInterruptedError } from '../../lib/http/ndjson';
import type { ByteReader } from '../../lib/http/ndjson';
import { parseOzicEvent } from './protocol';
import { prepareRequest } from './request';
import type { OzicMessage, OzicStreamEvent } from './types';

export interface ChatStreamOptions {
  messages: OzicMessage[];
  sessionId: string;
  signal: AbortSignal;
  images?: { data: string; mimeType: string }[];
  onEvent: (event: OzicStreamEvent) => void;
}

export type ChatTransport = (options: ChatStreamOptions) => Promise<void>;
export type ChatFetch = (
  url: string,
  init: {
    method: 'POST';
    headers: Record<string, string>;
    body: string;
    signal: AbortSignal;
  },
) => Promise<{
  ok: boolean;
  status: number;
  body: { getReader(): ByteReader } | null;
}>;

export async function streamChat(
  baseUrl: string,
  fetcher: ChatFetch,
  options: ChatStreamOptions,
) {
  const response = await fetcher(`${baseUrl}/ozic/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/x-ndjson',
      'x-session-id': options.sessionId,
    },
    body: prepareRequest(options.messages, options.sessionId, options.images),
    signal: options.signal,
  }).catch(() => {
    throw new StreamInterruptedError();
  });
  if (!response.ok) {
    if (response.body)
      await response.body
        .getReader()
        .cancel()
        .catch(() => {});
    if (response.status === 413)
      throw new Error(
        '대화가 너무 깁니다. 새 대화를 시작하거나 질문을 줄여 주세요.',
      );
    if (response.status === 429)
      throw new Error('지금 사용자가 많습니다. 잠시 후 다시 질문해 주세요.');
    throw new Error(
      `서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요. (${response.status})`,
    );
  }
  if (!response.body) throw new StreamInterruptedError();
  // Convert only read failures to interruptions. Parsing and callback errors remain errors.
  const reader = response.body.getReader();
  await consumeNdjson(
    {
      read: () =>
        reader.read().catch(() => {
          throw new StreamInterruptedError();
        }),
      cancel: () => reader.cancel(),
      releaseLock: () => reader.releaseLock(),
    },
    options.signal,
    (value) => {
      const event = parseOzicEvent(value);
      if (!event) return true;
      if (event.type === 'error')
        throw new Error(
          event.message.slice(0, 1000) || '답변을 생성하지 못했습니다.',
        );
      options.onEvent(event);
      return event.type !== 'done';
    },
  );
}
