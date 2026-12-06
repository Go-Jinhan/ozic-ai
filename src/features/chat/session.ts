import { StreamInterruptedError } from '../../lib/http/ndjson';
import { injectAgePrompt, type AgeTierId } from './content/ageTiers';
import { findPreset } from './content/selection';
import { MAX_QUESTION_LENGTH } from './request';
import type { ChatTransport } from './stream';
import type {
  OzicAttachedImage,
  OzicMessage,
  OzicSource,
  OzicStreamEvent,
} from './types';

export type AnswerStatus =
  'streaming' | 'completed' | 'cancelled' | 'interrupted' | 'error';
export interface ChatTurn {
  age: AgeTierId;
  id: string;
  question: string;
  /** Legacy single attachment; new turns use `images`. */
  image?: OzicAttachedImage;
  images?: OzicAttachedImage[];
  photoOnly?: boolean;
  answer: string;
  sources: OzicSource[];
  notebookIds: string[];
  status: AnswerStatus;
  kind?: 'preset';
  notice?: string;
}
/** Attachments of a turn, including the legacy single `image` field. */
export function turnImages(turn: ChatTurn): OzicAttachedImage[] {
  return turn.images?.length ? turn.images : turn.image ? [turn.image] : [];
}
function toPayload(images: OzicAttachedImage[]) {
  return images.length
    ? images.map(({ data, mimeType }) => ({ data, mimeType }))
    : undefined;
}
export interface ChatSnapshot {
  turns: ChatTurn[];
  activeId: string | null;
}
const newSessionId = () =>
  `rn_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

const photoQuestion = '이 사진 속 내용을 분석하고 설명해 주세요.';
function previousMessages(turns: ChatTurn[]): OzicMessage[] {
  return turns.flatMap((turn): OzicMessage[] => {
    const messages: OzicMessage[] = [
      {
        role: 'user',
        content: turn.photoOnly ? '[사진 첨부 질문]' : turn.question,
      },
    ];
    if (turn.answer && turn.status !== 'error')
      messages.push({ role: 'model', content: turn.answer });
    return messages;
  });
}

function continuationPrompt(userQuestion: string, partial: string) {
  const safePartialContext =
    partial.length > 800
      ? `... (앞 내용 생략) ...\n${partial.slice(-800)}`
      : partial;
  return `[원래 질문]: ${userQuestion}

[이전 답변 출력 내용 (네트워크/새로고침으로 중단됨)]:
"${safePartialContext}"

[지침]:
이전에 위 [원래 질문]에 대해 답변을 생성하던 중 새로고침/네트워크 렉으로 인해 답변이 [이전 답변 출력 내용]에서 중단되었습니다.
[이전 답변 출력 내용]의 마지막 문맥 바로 뒤에 이어질 내용(다음 단어/문장)부터 작성해 주세요.
주의사항:
1. "안녕하세요", "오직입니다", "[원래 질문]" 등의 인사말, 서두, 질문 재언급을 절대로 하지 마십시오.
2. 이미 출력된 [이전 답변 출력 내용]의 텍스트를 절대로 다시 중복해서 쓰지 마십시오.
3. 끊긴 지점 바로 다음 단어부터 이어지는 자연스러운 문장만 곧바로 출력하십시오.`;
}

/** Memory-only conversation. Request ownership guards every event and completion. */
export class ChatSession {
  private snapshot: ChatSnapshot = { turns: [], activeId: null };
  private listeners = new Set<() => void>();
  private active: { id: string; abort: AbortController } | null = null;
  private sequence = 0;
  private sessionId = newSessionId();
  constructor(
    private transport: ChatTransport,
    private createId: () => string = newSessionId,
  ) {}
  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private publish(snapshot: ChatSnapshot) {
    this.snapshot = snapshot;
    this.listeners.forEach((listener) => listener());
  }
  private update(id: string, change: Partial<ChatTurn>, terminal = false) {
    this.publish({
      activeId: terminal ? null : (this.active?.id ?? null),
      turns: this.snapshot.turns.map((turn) =>
        turn.id === id ? { ...turn, ...change } : turn,
      ),
    });
  }
  send(
    rawQuestion: string,
    age: AgeTierId = 'general',
    attached?: OzicAttachedImage | OzicAttachedImage[] | null,
    editId?: string,
  ): boolean {
    const images = attached
      ? Array.isArray(attached)
        ? attached
        : [attached]
      : [];
    const hasImage = images.length > 0;
    const question = rawQuestion.trim() || (hasImage ? photoQuestion : '');
    if (this.active || !question || question.length > MAX_QUESTION_LENGTH)
      return false;
    const index =
      editId === undefined
        ? this.snapshot.turns.length
        : this.snapshot.turns.findIndex((turn) => turn.id === editId);
    if (index < 0) return false;
    const prior = this.snapshot.turns.slice(0, index);
    if (!hasImage && editId === undefined) {
      const preset = findPreset(question, age);
      if (preset) {
        this.publish({
          activeId: null,
          turns: [
            ...this.snapshot.turns,
            {
              id: this.nextId(),
              age,
              question,
              answer: preset.content,
              sources: [],
              notebookIds: [],
              status: 'completed',
              kind: 'preset',
            },
          ],
        });
        return true;
      }
    }
    const photoOnly = !rawQuestion.trim() && hasImage;
    const messages = previousMessages(prior);
    messages.push({
      role: 'user',
      content: photoOnly ? photoQuestion : injectAgePrompt(question, age),
    });
    const id = this.nextId();
    const abort = new AbortController();
    this.active = { id, abort };
    this.publish({
      activeId: id,
      turns: [
        ...prior,
        {
          id,
          question,
          age,
          ...(hasImage ? { images } : {}),
          ...(photoOnly ? { photoOnly: true } : {}),
          answer: '',
          sources: [],
          notebookIds: [],
          status: 'streaming',
        },
      ],
    });
    void this.run(id, abort, messages, toPayload(images));
    return true;
  }
  private async run(
    id: string,
    abort: AbortController,
    messages: OzicMessage[],
    images?: { data: string; mimeType: string }[],
  ) {
    try {
      await this.transport({
        messages,
        sessionId: this.sessionId,
        signal: abort.signal,
        images,
        onEvent: (event) => {
          if (this.active?.id !== id || abort.signal.aborted) return;
          this.receive(id, event);
        },
      });
      if (this.active?.abort === abort) throw new StreamInterruptedError();
    } catch (error) {
      if (this.active?.abort !== abort) return;
      this.active = null;
      this.update(
        id,
        {
          status:
            error instanceof StreamInterruptedError ? 'interrupted' : 'error',
          notice:
            error instanceof Error
              ? error.message
              : '답변을 받지 못했습니다. 다시 질문해 주세요.',
        },
        true,
      );
    }
  }
  private receive(id: string, event: OzicStreamEvent) {
    const turn = this.snapshot.turns.find((item) => item.id === id);
    if (!turn) return;
    switch (event.type) {
      case 'delta':
        this.update(id, { answer: turn.answer + event.text });
        break;
      case 'sources':
        this.update(id, { sources: event.items });
        break;
      case 'reset':
        this.update(id, { answer: '', notebookIds: [] });
        break;
      case 'notebook':
        this.update(id, { notebookIds: event.ids ?? [event.id] });
        break;
      case 'done':
        this.active = null;
        this.update(id, { status: 'completed' }, true);
        break;
      case 'error':
        throw new Error(event.message);
    }
  }
  stop(reason: 'cancelled' | 'interrupted' = 'cancelled') {
    const active = this.active;
    if (!active) return;
    this.active = null;
    active.abort.abort();
    this.update(
      active.id,
      {
        status: reason,
        notice:
          reason === 'cancelled'
            ? '답변 생성을 중지했습니다.'
            : '앱을 벗어나 답변이 중단되었습니다. 받은 내용은 그대로 남아 있습니다.',
      },
      true,
    );
  }
  regenerate(id: string, age: AgeTierId = 'general', resume = false): boolean {
    if (this.active) return false;
    const turnIndex = this.snapshot.turns.findIndex((t) => t.id === id);
    if (turnIndex === -1) return false;
    const targetTurn = this.snapshot.turns[turnIndex];
    const question = targetTurn.question;

    if (targetTurn.photoOnly && !turnImages(targetTurn).length) return false;
    const continuing =
      resume &&
      targetTurn.status === 'interrupted' &&
      targetTurn.answer.trim().length >= 5;
    const messages = previousMessages(this.snapshot.turns.slice(0, turnIndex));
    const prompt = continuing
      ? continuationPrompt(question, targetTurn.answer)
      : targetTurn.photoOnly
        ? photoQuestion
        : injectAgePrompt(question, age);
    messages.push({ role: 'user', content: prompt });
    const abort = new AbortController();
    this.active = { id, abort };
    this.update(id, {
      answer: continuing ? targetTurn.answer : '',
      sources: continuing ? targetTurn.sources : [],
      notebookIds: continuing ? targetTurn.notebookIds : [],
      kind: undefined,
      age,
      status: 'streaming',
      notice: undefined,
    });
    void this.run(id, abort, messages, toPayload(turnImages(targetTurn)));
    return true;
  }
  private nextId() {
    return this.createId() + '_' + ++this.sequence;
  }
  restore(turns: ChatTurn[], sessionId: string) {
    this.stop('interrupted');
    this.sessionId = sessionId;
    this.publish({ turns, activeId: null });
  }
  clear() {
    this.stop();
    this.sessionId = newSessionId();
    this.publish({ turns: [], activeId: null });
  }
}
