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
  image?: OzicAttachedImage;
  answer: string;
  sources: OzicSource[];
  notebookIds: string[];
  status: AnswerStatus;
  kind?: 'preset';
  notice?: string;
}
export interface ChatSnapshot {
  turns: ChatTurn[];
  activeId: string | null;
}
const newSessionId = () =>
  `rn_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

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
      activeId: terminal ? null : this.snapshot.activeId,
      turns: this.snapshot.turns.map((turn) =>
        turn.id === id ? { ...turn, ...change } : turn,
      ),
    });
  }
  send(
    rawQuestion: string,
    age: AgeTierId = 'general',
    image?: OzicAttachedImage | null,
  ): boolean {
    const question =
      rawQuestion.trim() ||
      (image ? '이 사진 속 내용을 분석하고 설명해 주세요.' : '');
    if (this.active || !question || question.length > MAX_QUESTION_LENGTH)
      return false;
    if (!image) {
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
    const messages: OzicMessage[] = this.snapshot.turns
      .filter((turn) => turn.status === 'completed' && turn.answer.trim())
      .flatMap((turn): OzicMessage[] => [
        { role: 'user', content: turn.question },
        { role: 'model', content: turn.answer },
      ]);
    messages.push({ role: 'user', content: injectAgePrompt(question, age) });
    const id = this.nextId();
    const abort = new AbortController();
    this.active = { id, abort };
    this.publish({
      activeId: id,
      turns: [
        ...this.snapshot.turns,
        {
          id,
          question,
          age,
          image: image ?? undefined,
          answer: '',
          sources: [],
          notebookIds: [],
          status: 'streaming',
        },
      ],
    });
    const imagePayload = image
      ? { data: image.data, mimeType: image.mimeType }
      : undefined;
    void this.run(id, abort, messages, imagePayload);
    return true;
  }
  private async run(
    id: string,
    abort: AbortController,
    messages: OzicMessage[],
    image?: { data: string; mimeType: string },
  ) {
    try {
      await this.transport({
        messages,
        sessionId: this.sessionId,
        signal: abort.signal,
        image,
        onEvent: (event) => {
          if (this.active?.id !== id || abort.signal.aborted) return;
          this.receive(id, event);
        },
      });
      if (this.active?.id === id) throw new StreamInterruptedError();
    } catch (error) {
      if (this.active?.id !== id) return;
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
  regenerate(id: string, age: AgeTierId = 'general'): boolean {
    if (this.active) return false;
    const turnIndex = this.snapshot.turns.findIndex((t) => t.id === id);
    if (turnIndex === -1) return false;
    const targetTurn = this.snapshot.turns[turnIndex];
    const question = targetTurn.question;

    const priorTurns = this.snapshot.turns.slice(0, turnIndex);
    const messages: OzicMessage[] = priorTurns
      .filter((turn) => turn.status === 'completed' && turn.answer.trim())
      .flatMap((turn): OzicMessage[] => [
        {
          role: 'user',
          content: turn.question || (turn.image ? '[사진 첨부 질문]' : ''),
        },
        { role: 'model', content: turn.answer },
      ]);
    const currentPrompt = question
      ? injectAgePrompt(question, age)
      : targetTurn.image
        ? '이 사진 속 내용을 분석하고 설명해 주세요.'
        : '';
    messages.push({ role: 'user', content: currentPrompt });

    const abort = new AbortController();
    this.active = { id, abort };
    this.update(id, {
      answer: '',
      sources: [],
      notebookIds: [],
      status: 'streaming',
      notice: undefined,
    });
    const imagePayload = targetTurn.image
      ? { data: targetTurn.image.data, mimeType: targetTurn.image.mimeType }
      : undefined;
    void this.run(id, abort, messages, imagePayload);
    return true;
  }
  editAndResend(
    id: string,
    newQuestion: string,
    age: AgeTierId = 'general',
  ): boolean {
    if (this.active) return false;
    const turnIndex = this.snapshot.turns.findIndex((t) => t.id === id);
    if (turnIndex === -1) return false;

    const trimmed = newQuestion.trim();
    if (!trimmed || trimmed.length > MAX_QUESTION_LENGTH) return false;

    // Truncate turns after this index
    const priorTurns = this.snapshot.turns.slice(0, turnIndex);
    this.publish({
      activeId: null,
      turns: priorTurns,
    });
    return this.send(trimmed, age);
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
