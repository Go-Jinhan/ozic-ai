/** 앱 런타임 오류를 백엔드(POST /ozic/client-error)로 보낸다. 웹훅 등 비밀은 서버에만 둔다. */

export type ErrorReportFetch = (
  url: string,
  init: {
    method: 'POST';
    headers: Record<string, string>;
    body: string;
    signal?: AbortSignal;
  },
) => Promise<unknown>;

export interface ClientErrorReporterOptions {
  /** 호출 시점에 API base URL을 반환한다. 설정이 없으면 throw해도 된다. */
  getBaseUrl: () => string;
  fetcher: ErrorReportFetch;
  /** true이면 아무것도 전송하지 않는다(__DEV__). */
  disabled: boolean;
  platform: string;
  appVersion: string;
  now?: () => number;
  /** 세션당 최대 전송 횟수. */
  maxReports?: number;
  /** 같은 오류를 다시 보내지 않는 시간(ms). */
  dedupeWindowMs?: number;
  timeoutMs?: number;
}

export interface ClientErrorContext {
  source: 'global' | 'unhandledrejection';
  isFatal?: boolean;
}

const MAX_MESSAGE = 500;
const MAX_STACK = 4000;

function clip(value: string, max: number) {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

export function normalizeError(error: unknown): {
  name: string;
  message: string;
  stack?: string;
} {
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  if (typeof error === 'string') return { name: 'Error', message: error };
  try {
    return {
      name: 'NonError',
      message: JSON.stringify(error) ?? String(error),
    };
  } catch {
    return { name: 'NonError', message: String(error) };
  }
}

export function createClientErrorReporter(options: ClientErrorReporterOptions) {
  const now = options.now ?? Date.now;
  const maxReports = options.maxReports ?? 5;
  const dedupeWindowMs = options.dedupeWindowMs ?? 60_000;
  const timeoutMs = options.timeoutMs ?? 5_000;
  const recent = new Map<string, number>();
  let sent = 0;

  /** 전송을 시작했으면 true. 어떤 경우에도 throw하지 않는다(오류 보고가 앱을 다시 죽이면 안 된다). */
  function report(error: unknown, context: ClientErrorContext): boolean {
    try {
      if (options.disabled || sent >= maxReports) return false;

      const normalized = normalizeError(error);
      const message = clip(normalized.message, MAX_MESSAGE);
      const stack = normalized.stack && clip(normalized.stack, MAX_STACK);

      const key = `${normalized.name}:${message}`;
      const time = now();
      const last = recent.get(key);
      if (last !== undefined && time - last < dedupeWindowMs) return false;

      const baseUrl = options.getBaseUrl();
      recent.set(key, time);
      sent += 1;

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      void Promise.resolve(
        options.fetcher(`${baseUrl}/ozic/client-error`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: normalized.name,
            message,
            stack,
            source: context.source,
            isFatal: context.isFatal ?? false,
            platform: options.platform,
            appVersion: options.appVersion,
            occurredAt: new Date(time).toISOString(),
          }),
          signal: controller.signal,
        }),
      )
        .catch(() => {})
        .finally(() => clearTimeout(timer));
      return true;
    } catch {
      return false;
    }
  }

  return { report };
}
