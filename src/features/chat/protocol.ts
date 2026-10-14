import type { OzicSource, OzicStreamEvent } from './types';

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const nullableNumber = (value: unknown) => value === null || finite(value);
function isSource(value: unknown): value is OzicSource {
  return (
    record(value) &&
    typeof value.title === 'string' &&
    typeof value.source === 'string' &&
    typeof value.url === 'string' &&
    (value.category === null || typeof value.category === 'string') &&
    nullableNumber(value.startTime) &&
    nullableNumber(value.endTime) &&
    finite(value.similarity)
  );
}

/** Unknown event names are ignored for forward compatibility; known malformed events fail. */
export function parseOzicEvent(value: unknown): OzicStreamEvent | null {
  if (!record(value) || typeof value.type !== 'string')
    throw new Error('잘못된 답변 이벤트입니다.');
  switch (value.type) {
    case 'sources':
      if (Array.isArray(value.items) && value.items.every(isSource))
        return { type: 'sources', items: value.items };
      break;
    case 'delta':
      if (typeof value.text === 'string')
        return { type: 'delta', text: value.text };
      break;
    case 'reset':
      return { type: 'reset' };
    case 'done':
      return { type: 'done' };
    case 'notebook':
      if (
        typeof value.id === 'string' &&
        (value.ids === undefined ||
          (Array.isArray(value.ids) &&
            value.ids.every((id) => typeof id === 'string')))
      ) {
        return {
          type: 'notebook',
          id: value.id,
          ids: value.ids as string[] | undefined,
        };
      }
      break;
    case 'error':
      if (
        typeof value.message === 'string' &&
        (value.code === undefined || typeof value.code === 'string')
      ) {
        return { type: 'error', message: value.message, code: value.code };
      }
      break;
    default:
      return null;
  }
  throw new Error('답변 데이터에 필요한 정보가 빠져 있습니다.');
}

export function safeExternalUrl(value: string): string {
  const url = new URL(value);
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password
  ) {
    throw new Error('열 수 없는 출처 주소입니다.');
  }
  return url.toString();
}

/** Ported from hmchurch/frontend/src/lib/ozicApi.ts; no unsafe URL fallback. */
export function buildSourceLink(source: OzicSource): string {
  const url = new URL(safeExternalUrl(source.url));
  if (source.source === 'YOUTUBE' && source.startTime !== null) {
    url.searchParams.set('t', String(Math.floor(source.startTime)));
  }
  return url.toString();
}
