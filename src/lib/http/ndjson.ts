export class StreamInterruptedError extends Error {
  constructor() {
    super(
      '연결이 끊어져 답변이 중단되었습니다. 받은 내용은 그대로 남아 있습니다.',
    );
    this.name = 'StreamInterruptedError';
  }
}

export interface ByteReader {
  read(): Promise<{ done: boolean; value?: Uint8Array }>;
  cancel(): Promise<unknown>;
  releaseLock(): void;
}

// A callback returns false only for a terminal event. Protocol/callback errors propagate.
export async function consumeNdjson(
  reader: ByteReader,
  signal: AbortSignal,
  onValue: (value: unknown) => boolean,
): Promise<void> {
  const decoder = new TextDecoder();
  let buffer = '';
  const cancel = () => {
    void reader.cancel().catch(() => {});
  };
  signal.addEventListener('abort', cancel, { once: true });
  const dispatch = (line: string) => {
    if (!line.trim()) return true;
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      throw new Error(
        '답변 데이터 형식이 올바르지 않습니다. 다시 질문해 주세요.',
      );
    }
    return onValue(value);
  };
  try {
    while (true) {
      if (signal.aborted) throw new StreamInterruptedError();
      const chunk = await reader.read();
      if (signal.aborted) throw new StreamInterruptedError();
      buffer += chunk.done
        ? decoder.decode()
        : decoder.decode(chunk.value, { stream: true });
      let newline = buffer.indexOf('\n');
      while (newline !== -1) {
        if (newline > 1024 * 1024)
          throw new Error('답변 데이터가 너무 큽니다.');
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        if (!dispatch(line)) return;
        newline = buffer.indexOf('\n');
      }
      if (buffer.length > 1024 * 1024)
        throw new Error('답변 데이터가 너무 큽니다.');
      if (chunk.done) {
        if (buffer.trim() && !dispatch(buffer)) return;
        throw new StreamInterruptedError();
      }
    }
  } finally {
    signal.removeEventListener('abort', cancel);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
