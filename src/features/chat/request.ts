import type { OzicMessage } from './types';

export const MAX_QUESTION_LENGTH = 10000;
const MAX_REQUEST_BYTES = 3 * 1024 * 1024;
const MAX_CONTENT_LENGTH = 20000;
const OMITTED_HISTORY_PREFIX = '[이전 답변 앞부분 생략]\n';

/** Keep web history length, model-tail trimming and UTF-8 body size constraints. */
export function prepareRequest(
  messages: OzicMessage[],
  sessionId: string,
  image?: { data: string; mimeType: string },
): string {
  const prepared = messages.slice(-10).map((message) =>
    message.role === 'model' && message.content.length > MAX_CONTENT_LENGTH
      ? {
          ...message,
          content:
            OMITTED_HISTORY_PREFIX +
            message.content.slice(
              -(MAX_CONTENT_LENGTH - OMITTED_HISTORY_PREFIX.length),
            ),
        }
      : { ...message },
  );
  const serialize = () =>
    JSON.stringify({
      messages: prepared,
      sessionId,
      ...(image ? { image } : {}),
    });
  const bytes = () => new TextEncoder().encode(serialize()).byteLength;
  while (prepared.length > 1 && bytes() > Math.floor(MAX_REQUEST_BYTES * 0.9))
    prepared.shift();
  while (prepared.length > 1 && prepared[0].role !== 'user') prepared.shift();
  if (
    !prepared.length ||
    prepared.at(-1)?.role !== 'user' ||
    prepared.some(
      (message) =>
        !['user', 'model'].includes(message.role) ||
        !message.content.trim() ||
        message.content.length > MAX_CONTENT_LENGTH,
    )
  )
    throw new Error('질문과 대화 내용을 확인해 주세요.');
  if (bytes() > MAX_REQUEST_BYTES)
    throw new Error('대화가 너무 깁니다. 새 대화를 시작해 주세요.');
  return serialize();
}
