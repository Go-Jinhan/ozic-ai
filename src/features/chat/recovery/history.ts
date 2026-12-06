import { AGE_TIERS, type AgeTierId } from '../content/ageTiers';
import { parseOzicEvent } from '../protocol';
import { MAX_QUESTION_LENGTH } from '../request';
import type { AnswerStatus, ChatTurn } from '../session';

/** Local format only. Server jobs and installation credentials need a separate contract. */
export interface SavedTurn extends Omit<ChatTurn, 'id' | 'image' | 'images'> {
  id: string;
  age: AgeTierId;
}

export interface SavedConversation {
  id: string;
  sessionId: string;
  createdAt: number;
  updatedAt: number;
  selectedAge: AgeTierId;
  turns: SavedTurn[];
}

export interface SavedHistory {
  schemaVersion: 1;
  selectedConversationId: string | null;
  conversations: SavedConversation[];
}

export type HistoryReadResult =
  | { kind: 'missing' }
  | { kind: 'ready'; history: SavedHistory }
  | { kind: 'unsupported'; version: number }
  | { kind: 'corrupt' };

const statuses: AnswerStatus[] = [
  'streaming',
  'completed',
  'cancelled',
  'interrupted',
  'error',
];

function invalid(): never {
  // Never include stored questions/answers in diagnostic errors.
  throw new Error('Invalid local chat history');
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return invalid();
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  if (typeof value !== 'string') return invalid();
  return value;
}

function identifier(value: unknown): string {
  const id = text(value);
  if (!id.trim() || id.length > 128) return invalid();
  return id;
}

function timestamp(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0)
    return invalid();
  return value;
}

function age(value: unknown): AgeTierId {
  const tier = AGE_TIERS.find((item) => item.id === value);
  return tier?.id ?? invalid();
}

function turn(value: unknown): SavedTurn {
  const item = record(value);
  const status = statuses.find((candidate) => candidate === item.status);
  if (!status || (item.kind !== undefined && item.kind !== 'preset'))
    return invalid();
  if (item.kind === 'preset' && status !== 'completed') return invalid();
  const question = text(item.question);
  if (!question.trim() || question.length > MAX_QUESTION_LENGTH)
    return invalid();
  const sources = parseOzicEvent({ type: 'sources', items: item.sources });
  if (sources?.type !== 'sources' || !Array.isArray(item.notebookIds))
    return invalid();
  const notice = item.notice === undefined ? undefined : text(item.notice);
  return {
    id: identifier(item.id),
    age: age(item.age),
    question,
    ...(item.photoOnly === true ? { photoOnly: true } : {}),
    answer: text(item.answer),
    sources: sources.items.map((source) => ({
      title: source.title,
      source: source.source,
      url: source.url,
      category: source.category,
      startTime: source.startTime,
      endTime: source.endTime,
      similarity: source.similarity,
    })),
    notebookIds: item.notebookIds.map(text),
    status: status === 'streaming' ? 'interrupted' : status,
    ...(item.kind === 'preset' ? { kind: 'preset' } : {}),
    ...(status === 'streaming'
      ? {
          notice:
            '앱이 종료되어 답변이 중단되었습니다. 받은 내용은 그대로 남아 있습니다.',
        }
      : notice !== undefined
        ? { notice }
        : {}),
  };
}

function conversation(value: unknown): SavedConversation {
  const item = record(value);
  const createdAt = timestamp(item.createdAt);
  const updatedAt = timestamp(item.updatedAt);
  if (updatedAt < createdAt || !Array.isArray(item.turns)) return invalid();
  return {
    id: identifier(item.id),
    sessionId: identifier(item.sessionId),
    createdAt,
    updatedAt,
    selectedAge: age(item.selectedAge),
    turns: item.turns.map(turn),
  };
}

/** Pure read boundary. The caller must preserve storage on unsupported/corrupt results. */
export function readHistory(raw: string | null): HistoryReadResult {
  if (raw === null) return { kind: 'missing' };
  try {
    const document = record(JSON.parse(raw));
    const version = timestamp(document.schemaVersion);
    if (version < 1) return invalid();
    if (version !== 1) return { kind: 'unsupported', version };
    if (!Array.isArray(document.conversations)) return invalid();
    const conversations = document.conversations.map(conversation);
    const ids = new Set<string>();
    const turnIds = new Set<string>();
    for (const item of conversations) {
      if (ids.has(item.id)) return invalid();
      ids.add(item.id);
      for (const savedTurn of item.turns) {
        if (turnIds.has(savedTurn.id)) return invalid();
        turnIds.add(savedTurn.id);
      }
    }
    const selectedConversationId =
      document.selectedConversationId === null
        ? null
        : identifier(document.selectedConversationId);
    if (selectedConversationId !== null && !ids.has(selectedConversationId))
      return invalid();
    return {
      kind: 'ready',
      history: { schemaVersion: 1, selectedConversationId, conversations },
    };
  } catch {
    return { kind: 'corrupt' };
  }
}
